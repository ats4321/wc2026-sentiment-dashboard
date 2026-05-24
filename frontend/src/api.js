const BASE = "";

async function fetchJSON(url) {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} from ${url}`);
  }
  return res.json();
}

export async function getTeams() {
  return fetchJSON(`${BASE}/api/teams`);
}

export async function getOverview() {
  return fetchJSON(`${BASE}/api/sentiment/overview`);
}

export async function getTeamSentiment(name, hours = 24) {
  const params = new URLSearchParams({ name, hours: String(hours) });
  return fetchJSON(`${BASE}/api/sentiment/team?${params}`);
}

export async function getTrending() {
  return fetchJSON(`${BASE}/api/sentiment/trending`);
}

export async function getScraperStatus() {
  return fetchJSON(`${BASE}/api/scraper/status`);
}
