import React, { useState, useEffect, useCallback } from "react";
import { getTeams, getTeamSentiment, getTrending } from "./api.js";
import { useSentiment } from "./hooks/useSentiment.js";
import TeamList from "./components/TeamList.jsx";
import TeamDetail from "./components/TeamDetail.jsx";
import TrendingPanel from "./components/TrendingPanel.jsx";

const REFRESH_INTERVAL_MS = 5 * 60 * 1000; // 5 minutes

export default function App() {
  const [teams, setTeams] = useState([]);
  const [selectedTeam, setSelectedTeam] = useState(null);
  const [teamSentiment, setTeamSentiment] = useState(null);
  const [teamLoading, setTeamLoading] = useState(false);
  const [trending, setTrending] = useState(null);

  const { overview, loading: overviewLoading, error: overviewError, lastUpdated, refresh: refreshOverview } = useSentiment();

  // Load teams once on mount
  useEffect(() => {
    getTeams()
      .then(setTeams)
      .catch((err) => console.error("Failed to load teams:", err));
  }, []);

  // Load trending on mount and every 5 min
  const refreshTrending = useCallback(() => {
    getTrending()
      .then(setTrending)
      .catch((err) => console.error("Failed to load trending:", err));
  }, []);

  useEffect(() => {
    refreshTrending();
    const interval = setInterval(refreshTrending, REFRESH_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [refreshTrending]);

  // Load team sentiment when selected team changes
  const loadTeamSentiment = useCallback(async (team) => {
    if (!team) {
      setTeamSentiment(null);
      return;
    }
    setTeamLoading(true);
    try {
      const data = await getTeamSentiment(team.name, 24);
      setTeamSentiment(data);
    } catch (err) {
      console.error("Failed to load team sentiment:", err);
      setTeamSentiment(null);
    } finally {
      setTeamLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTeamSentiment(selectedTeam);
  }, [selectedTeam, loadTeamSentiment]);

  // Auto-refresh team sentiment every 5 min when a team is selected
  useEffect(() => {
    if (!selectedTeam) return;
    const interval = setInterval(() => loadTeamSentiment(selectedTeam), REFRESH_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [selectedTeam, loadTeamSentiment]);

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        minHeight: "100vh",
        maxWidth: "1400px",
        margin: "0 auto",
        padding: "0 16px",
      }}
    >
      {/* Header */}
      <header
        style={{
          padding: "18px 0 14px",
          borderBottom: "1px solid #30363d",
          marginBottom: "20px",
          display: "flex",
          alignItems: "center",
          gap: "14px",
          flexWrap: "wrap",
        }}
      >
        <span style={{ fontSize: "28px" }}>⚽</span>
        <div>
          <h1 style={{ margin: 0, color: "#C5A028", fontSize: "20px", fontWeight: 700, letterSpacing: "0.3px" }}>
            WC 2026 Sentiment Dashboard
          </h1>
          <p style={{ margin: "2px 0 0", color: "#8b949e", fontSize: "12px" }}>
            Live Reddit sentiment tracking for all 48 FIFA World Cup 2026 teams
          </p>
        </div>
        {overviewLoading && (
          <span style={{ color: "#8b949e", fontSize: "12px", marginLeft: "auto" }}>
            Loading...
          </span>
        )}
        {overviewError && (
          <span style={{ color: "#da3633", fontSize: "12px", marginLeft: "auto" }}>
            API error — is the backend running?
          </span>
        )}
      </header>

      {/* Trending panel */}
      <TrendingPanel trending={trending} lastUpdated={lastUpdated} />

      {/* Main two-column layout */}
      <div
        style={{
          display: "flex",
          gap: "20px",
          flex: 1,
          minHeight: 0,
          paddingBottom: "24px",
        }}
      >
        {/* Left: Team List — 40% */}
        <div
          style={{
            width: "40%",
            flexShrink: 0,
            background: "#161b22",
            border: "1px solid #30363d",
            borderRadius: "8px",
            padding: "16px",
            minWidth: "240px",
          }}
        >
          <h2
            style={{
              margin: "0 0 14px 0",
              color: "#8b949e",
              fontSize: "12px",
              textTransform: "uppercase",
              letterSpacing: "0.5px",
              fontWeight: 600,
            }}
          >
            Teams ({teams.length})
          </h2>
          <TeamList
            teams={teams}
            overview={overview}
            selectedTeam={selectedTeam}
            onSelectTeam={setSelectedTeam}
          />
        </div>

        {/* Right: Team Detail — 60% */}
        <div
          style={{
            flex: 1,
            background: "#161b22",
            border: "1px solid #30363d",
            borderRadius: "8px",
            padding: "20px",
            overflowY: "auto",
            maxHeight: "calc(100vh - 160px)",
          }}
        >
          {selectedTeam ? (
            teamLoading && !teamSentiment ? (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  height: "200px",
                  color: "#8b949e",
                  fontSize: "14px",
                }}
              >
                Loading {selectedTeam.name} sentiment...
              </div>
            ) : (
              <TeamDetail team={selectedTeam} sentiment={teamSentiment} />
            )
          ) : (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                height: "300px",
                gap: "12px",
              }}
            >
              <span style={{ fontSize: "48px" }}>🌍</span>
              <p style={{ color: "#8b949e", fontSize: "14px", margin: 0, textAlign: "center" }}>
                Select a team to view sentiment details
              </p>
              <p style={{ color: "#6e7681", fontSize: "12px", margin: 0, textAlign: "center" }}>
                Showing data from the last 24 hours of Reddit posts
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
