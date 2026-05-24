import praw
import os
import sys
import time
import argparse
from datetime import datetime, timedelta
from apscheduler.schedulers.background import BackgroundScheduler
from sqlalchemy.orm import Session

# Ensure project root is on path
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from config.settings import (
    SCRAPE_INTERVAL_MINUTES,
    POSTS_PER_TEAM,
    EXCERPT_MAX_LENGTH,
    TOP_POSTS_PER_SUBREDDIT,
    COMMENTS_PER_POST,
    SCRAPE_TEAMS_PER_MINUTE,
    POST_RETENTION_DAYS,
)
from config.team_subreddits import TEAM_SUBREDDITS
from backend.database import SessionLocal, create_tables
from backend.models import Post
from backend.sentiment import analyze


def get_reddit():
    """Return a read-only PRAW Reddit instance using environment variables."""
    client_id = os.getenv("REDDIT_CLIENT_ID")
    if not client_id:
        raise EnvironmentError(
            "REDDIT_CLIENT_ID is not set. "
            "Please copy .env.example to .env and fill in your Reddit credentials."
        )
    return praw.Reddit(
        client_id=client_id,
        client_secret=os.getenv("REDDIT_CLIENT_SECRET"),
        user_agent=os.getenv("REDDIT_USER_AGENT", "wc2026-sentiment/1.0"),
    )


def _existing_post_ids(db: Session) -> set:
    """Return the set of post_ids already stored in the database."""
    rows = db.query(Post.post_id).filter(Post.post_id.isnot(None)).all()
    return {r[0] for r in rows}


def scrape_team(
    team_name: str,
    reddit,
    db: Session,
    dry_run: bool = False,
) -> int:
    """
    Scrape Reddit for posts/comments about team_name.

    Returns the number of new items stored (or that would be stored in dry-run).
    """
    existing_ids = _existing_post_ids(db)
    new_count = 0

    search_query = team_name
    subreddit_str = "soccer+worldcup"

    try:
        subreddit = reddit.subreddit(subreddit_str)
        posts = list(subreddit.search(search_query, sort="new", limit=POSTS_PER_TEAM))
    except Exception as exc:
        print(f"[scraper] Error fetching posts for {team_name}: {exc}")
        return 0

    top_posts = sorted(posts, key=lambda p: p.score, reverse=True)[:TOP_POSTS_PER_SUBREDDIT]

    for post in posts:
        post_id = f"post_{post.id}"
        if post_id in existing_ids:
            continue

        text = (post.title + " " + (post.selftext or ""))[:500]
        result = analyze(text)
        excerpt = post.title[:EXCERPT_MAX_LENGTH]
        source_url = f"https://reddit.com{post.permalink}"
        ts = datetime.utcfromtimestamp(post.created_utc)

        if dry_run:
            print(
                f"  [POST] {team_name} | {result['label']:8s} ({result['compound']:+.3f}) "
                f"| {post.score:5d} upvotes | {excerpt[:60]!r}"
            )
        else:
            new_post = Post(
                team=team_name,
                excerpt=excerpt,
                compound_score=result["compound"],
                label=result["label"],
                timestamp=ts,
                source=source_url,
                upvotes=post.score,
                post_id=post_id,
            )
            db.add(new_post)

        existing_ids.add(post_id)
        new_count += 1

    # Fetch comments for top posts
    for post in top_posts:
        try:
            post.comments.replace_more(limit=0)
            comments = list(post.comments)[:COMMENTS_PER_POST]
        except Exception as exc:
            print(f"[scraper] Error fetching comments for post {post.id}: {exc}")
            continue

        for comment in comments:
            comment_id = f"comment_{comment.id}"
            if comment_id in existing_ids:
                continue

            body = getattr(comment, "body", "") or ""
            if not body or body == "[deleted]" or body == "[removed]":
                continue

            result = analyze(body[:500])
            excerpt = body[:EXCERPT_MAX_LENGTH]
            source_url = f"https://reddit.com{post.permalink}"
            ts = datetime.utcfromtimestamp(comment.created_utc)

            if dry_run:
                print(
                    f"  [CMMT] {team_name} | {result['label']:8s} ({result['compound']:+.3f}) "
                    f"| {excerpt[:60]!r}"
                )
            else:
                new_comment = Post(
                    team=team_name,
                    excerpt=excerpt,
                    compound_score=result["compound"],
                    label=result["label"],
                    timestamp=ts,
                    source=source_url,
                    upvotes=getattr(comment, "score", 0),
                    post_id=comment_id,
                )
                db.add(new_comment)

            existing_ids.add(comment_id)
            new_count += 1

    if not dry_run:
        try:
            db.commit()
        except Exception as exc:
            db.rollback()
            print(f"[scraper] DB commit error for {team_name}: {exc}")
            return 0

    return new_count


def scrape_all(dry_run: bool = False):
    """Scrape all teams, rate-limited to SCRAPE_TEAMS_PER_MINUTE teams per minute."""
    try:
        reddit = get_reddit()
    except EnvironmentError as exc:
        print(f"[scraper] Cannot start scrape: {exc}")
        return

    delay = 60.0 / SCRAPE_TEAMS_PER_MINUTE
    total_new = 0

    for team_name in TEAM_SUBREDDITS:
        print(f"[scraper] Scraping {team_name}...")
        db = SessionLocal()
        try:
            count = scrape_team(team_name, reddit, db, dry_run=dry_run)
            total_new += count
            print(f"[scraper] {team_name}: {count} new items")
        finally:
            db.close()

        # PRAW has built-in rate limiting; this adds our own per-team throttle
        time.sleep(delay)

    print(f"[scraper] Scrape complete. Total new items: {total_new}")


def cleanup_old_posts(db: Session = None):
    """Delete posts older than POST_RETENTION_DAYS days."""
    close_after = db is None
    if db is None:
        db = SessionLocal()

    cutoff = datetime.utcnow() - timedelta(days=POST_RETENTION_DAYS)
    try:
        deleted = db.query(Post).filter(Post.timestamp < cutoff).delete()
        db.commit()
        print(f"[scraper] Cleanup: removed {deleted} old posts (cutoff={cutoff.date()})")
    except Exception as exc:
        db.rollback()
        print(f"[scraper] Cleanup error: {exc}")
    finally:
        if close_after:
            db.close()


def start_scheduler() -> BackgroundScheduler:
    """Create and configure APScheduler with scrape and cleanup jobs."""
    scheduler = BackgroundScheduler()

    scheduler.add_job(
        scrape_all,
        "interval",
        minutes=SCRAPE_INTERVAL_MINUTES,
        id="scrape_all",
        replace_existing=True,
        next_run_time=datetime.utcnow(),  # run immediately on startup
    )

    scheduler.add_job(
        cleanup_old_posts,
        "cron",
        hour=3,
        minute=0,
        id="cleanup",
        replace_existing=True,
    )

    return scheduler


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="WC2026 Reddit sentiment scraper")
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Print results without writing to the database",
    )
    parser.add_argument(
        "--team",
        type=str,
        default=None,
        help="Scrape a single team by name (e.g. --team Brazil)",
    )
    args = parser.parse_args()

    if not args.dry_run:
        create_tables()

    if args.team:
        if args.team not in TEAM_SUBREDDITS:
            print(f"Unknown team: {args.team!r}")
            print(f"Available teams: {', '.join(sorted(TEAM_SUBREDDITS))}")
            sys.exit(1)

        try:
            reddit = get_reddit()
        except EnvironmentError as exc:
            print(exc)
            sys.exit(1)

        db = SessionLocal()
        try:
            count = scrape_team(args.team, reddit, db, dry_run=args.dry_run)
            print(f"\nDone. {count} new items {'would be stored' if args.dry_run else 'stored'}.")
        finally:
            db.close()
    else:
        scrape_all(dry_run=args.dry_run)
