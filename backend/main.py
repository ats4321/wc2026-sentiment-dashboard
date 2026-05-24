import sys
import os

# Ensure project root is on path so config/ and backend/ are importable
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from fastapi import FastAPI, Depends, Query
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from sqlalchemy import func, desc
from datetime import datetime, timedelta
from typing import Optional

from backend.database import get_db, create_tables
from backend.models import Post
from backend.teams import TEAMS
from backend.scraper import start_scheduler

app = FastAPI(title="WC2026 Sentiment API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)

_scheduler = None
_last_run: Optional[datetime] = None


@app.on_event("startup")
async def startup():
    global _scheduler
    create_tables()
    if os.getenv("REDDIT_CLIENT_ID"):
        _scheduler = start_scheduler()
        _scheduler.start()
        print("[main] Scheduler started.")
    else:
        print(
            "[main] REDDIT_CLIENT_ID not set — scraper disabled. "
            "Set credentials in .env to enable live data."
        )


@app.on_event("shutdown")
async def shutdown():
    global _scheduler
    if _scheduler and _scheduler.running:
        _scheduler.shutdown(wait=False)


# ---------------------------------------------------------------------------
# Endpoints
# ---------------------------------------------------------------------------


@app.get("/teams")
def get_teams():
    """Return the full list of WC 2026 teams."""
    return TEAMS


@app.get("/sentiment/overview")
def sentiment_overview(db: Session = Depends(get_db)):
    """
    Aggregate sentiment for all teams over the last 24 hours.
    Returns a list sorted by avg compound score descending.
    """
    since = datetime.utcnow() - timedelta(hours=24)

    rows = (
        db.query(
            Post.team,
            func.avg(Post.compound_score).label("avg_score"),
            func.count(Post.id).label("total"),
            func.sum(
                func.cast(Post.label == "positive", int)
            ).label("positive_count"),
            func.sum(
                func.cast(Post.label == "neutral", int)
            ).label("neutral_count"),
            func.sum(
                func.cast(Post.label == "negative", int)
            ).label("negative_count"),
        )
        .filter(Post.timestamp >= since)
        .group_by(Post.team)
        .order_by(desc("avg_score"))
        .all()
    )

    result = []
    for row in rows:
        total = row.total or 1
        result.append(
            {
                "team": row.team,
                "avg_score": round(row.avg_score or 0.0, 4),
                "positive_count": int(row.positive_count or 0),
                "neutral_count": int(row.neutral_count or 0),
                "negative_count": int(row.negative_count or 0),
                "total_count": int(total),
                "positive_pct": round((row.positive_count or 0) / total * 100, 1),
                "neutral_pct": round((row.neutral_count or 0) / total * 100, 1),
                "negative_pct": round((row.negative_count or 0) / total * 100, 1),
            }
        )
    return result


@app.get("/sentiment/team")
def sentiment_team(
    name: str = Query(..., description="Team name"),
    hours: int = Query(24, ge=1, le=168, description="Lookback window in hours"),
    db: Session = Depends(get_db),
):
    """
    Detailed sentiment for a single team.
    Returns avg score, percentages, hourly timeline, and top posts.
    """
    since = datetime.utcnow() - timedelta(hours=hours)

    posts = (
        db.query(Post)
        .filter(Post.team == name, Post.timestamp >= since)
        .all()
    )

    if not posts:
        return {
            "team": name,
            "avg_score": 0.0,
            "positive_pct": 0.0,
            "neutral_pct": 0.0,
            "negative_pct": 0.0,
            "total_count": 0,
            "timeline": [],
            "top_posts": [],
        }

    total = len(posts)
    avg_score = sum(p.compound_score for p in posts) / total
    positive_count = sum(1 for p in posts if p.label == "positive")
    neutral_count = sum(1 for p in posts if p.label == "neutral")
    negative_count = sum(1 for p in posts if p.label == "negative")

    # Build hourly timeline buckets
    timeline_map: dict = {}
    for p in posts:
        bucket = p.timestamp.replace(minute=0, second=0, microsecond=0)
        key = bucket.isoformat()
        if key not in timeline_map:
            timeline_map[key] = {"scores": [], "count": 0}
        timeline_map[key]["scores"].append(p.compound_score)
        timeline_map[key]["count"] += 1

    timeline = [
        {
            "hour": key,
            "avg_score": round(sum(v["scores"]) / len(v["scores"]), 4),
            "post_count": v["count"],
        }
        for key, v in sorted(timeline_map.items())
    ]

    # Top 5 posts by upvotes
    top_posts_raw = sorted(posts, key=lambda p: p.upvotes or 0, reverse=True)[:5]
    top_posts = [
        {
            "excerpt": p.excerpt,
            "compound_score": round(p.compound_score, 4),
            "upvotes": p.upvotes or 0,
            "source_url": p.source or "",
        }
        for p in top_posts_raw
    ]

    return {
        "team": name,
        "avg_score": round(avg_score, 4),
        "positive_pct": round(positive_count / total * 100, 1),
        "neutral_pct": round(neutral_count / total * 100, 1),
        "negative_pct": round(negative_count / total * 100, 1),
        "total_count": total,
        "timeline": timeline,
        "top_posts": top_posts,
    }


@app.get("/sentiment/trending")
def sentiment_trending(db: Session = Depends(get_db)):
    """
    Compare sentiment in the last 2 hours vs 2-4 hours ago.
    Returns top 3 risers and top 3 fallers.
    Only includes teams with at least 3 posts in the last 4 hours.
    """
    now = datetime.utcnow()
    window_recent_start = now - timedelta(hours=2)
    window_older_start = now - timedelta(hours=4)
    window_older_end = now - timedelta(hours=2)

    recent_rows = (
        db.query(
            Post.team,
            func.avg(Post.compound_score).label("avg_score"),
            func.count(Post.id).label("post_count"),
        )
        .filter(Post.timestamp >= window_recent_start)
        .group_by(Post.team)
        .all()
    )

    older_rows = (
        db.query(
            Post.team,
            func.avg(Post.compound_score).label("avg_score"),
            func.count(Post.id).label("post_count"),
        )
        .filter(Post.timestamp >= window_older_start, Post.timestamp < window_older_end)
        .group_by(Post.team)
        .all()
    )

    # Count total posts in last 4h per team
    total_rows = (
        db.query(
            Post.team,
            func.count(Post.id).label("total"),
        )
        .filter(Post.timestamp >= window_older_start)
        .group_by(Post.team)
        .all()
    )
    total_map = {r.team: r.total for r in total_rows}

    recent_map = {r.team: r.avg_score for r in recent_rows}
    older_map = {r.team: r.avg_score for r in older_rows}

    deltas = []
    for team in recent_map:
        if total_map.get(team, 0) < 3:
            continue
        if team not in older_map:
            continue
        delta = (recent_map[team] or 0.0) - (older_map[team] or 0.0)
        deltas.append(
            {
                "team": team,
                "delta": round(delta, 4),
                "current_score": round(recent_map[team] or 0.0, 4),
            }
        )

    deltas.sort(key=lambda x: x["delta"], reverse=True)
    risers = deltas[:3]
    fallers = list(reversed(deltas[-3:])) if len(deltas) >= 3 else []

    return {"risers": risers, "fallers": fallers}


@app.get("/scraper/status")
def scraper_status(db: Session = Depends(get_db)):
    """Return scraper run status and database stats."""
    total_posts = db.query(func.count(Post.id)).scalar() or 0
    teams_covered = db.query(func.count(func.distinct(Post.team))).scalar() or 0

    last_post = db.query(Post).order_by(desc(Post.timestamp)).first()
    last_run = last_post.timestamp.isoformat() if last_post else None

    return {
        "last_run": last_run,
        "total_posts_stored": int(total_posts),
        "teams_covered": int(teams_covered),
        "scheduler_running": _scheduler is not None and _scheduler.running,
    }
