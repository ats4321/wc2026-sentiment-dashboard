# WC 2026 Sentiment Dashboard

Live Reddit sentiment tracking for all 48 FIFA World Cup 2026 teams. Built with FastAPI, PRAW, VADER NLP, SQLite, React, and Recharts.

---

## Reddit App Registration

1. Go to https://www.reddit.com/prefs/apps
2. Click **"create another app..."** at the bottom
3. Fill in:
   - **Name**: `wc2026-sentiment` (or any name)
   - **Type**: select **script**
   - **Redirect URI**: `http://localhost:8080` (required but unused)
4. Click **Create app**
5. Copy the **client_id** (shown under the app name) and **client_secret**

---

## Setup

```bash
cd wc2026-sentiment
cp .env.example .env
# Edit .env with your Reddit credentials
```

### Backend

```bash
pip install -r backend/requirements.txt
python -m uvicorn backend.main:app --reload --port 8000
```

### Frontend

```bash
# In a new terminal
cd frontend
npm install
npm run dev
```

Open http://localhost:5173 in your browser.

### Test the scraper without DB writes

```bash
# From the project root:
python backend/scraper.py --dry-run --team Brazil

# Scrape all teams in dry-run mode:
python backend/scraper.py --dry-run
```

---

## Architecture

```
wc2026-sentiment/
├── config/           # Settings and team-subreddit mappings
├── backend/          # FastAPI + PRAW scraper + SQLite via SQLAlchemy
│   ├── main.py       # API endpoints
│   ├── scraper.py    # Reddit scraper with APScheduler
│   ├── sentiment.py  # VADER sentiment analysis
│   ├── models.py     # SQLAlchemy ORM models
│   ├── database.py   # DB engine and session
│   └── teams.py      # 48 WC 2026 team definitions
└── frontend/         # React + Vite + Recharts dashboard
    └── src/
        ├── App.jsx
        ├── api.js
        ├── hooks/useSentiment.js
        └── components/
```

---

## Key Notes

**Sentiment analysis**: Uses VADER (Valence Aware Dictionary and sEntiment Reasoner) — rule-based NLP, fully offline. No LLM or external API required.

**Rate limits**: Scrapes 4 teams per minute, 48 teams total per 15-minute cycle — well within Reddit's free tier limits. PRAW's built-in rate limiter is always active.

**Privacy**: Only post excerpts (280 chars) and upvote counts are stored. No usernames are recorded anywhere in the system.

**Auto-refresh**: The dashboard polls the API every 5 minutes. The scraper runs every 15 minutes via APScheduler.

**Data retention**: Posts older than 7 days are automatically deleted at 3am UTC daily.

---

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/teams` | All 48 WC 2026 teams |
| GET | `/sentiment/overview` | Aggregated sentiment for all teams (last 24h) |
| GET | `/sentiment/team?name=Brazil&hours=24` | Detailed sentiment for one team |
| GET | `/sentiment/trending` | Top 3 risers and fallers (last 2h vs 2-4h) |
| GET | `/scraper/status` | Scraper health and DB stats |
