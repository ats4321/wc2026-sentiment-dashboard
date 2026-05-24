import React, { useState, useMemo } from "react";
import SentimentPill from "./SentimentPill.jsx";
import Sparkline from "./Sparkline.jsx";

function labelFromScore(score) {
  if (score == null) return "neutral";
  if (score > 0.05) return "positive";
  if (score < -0.05) return "negative";
  return "neutral";
}

export default function TeamList({ teams, overview, selectedTeam, onSelectTeam }) {
  const [search, setSearch] = useState("");

  // Build a map of team name -> overview data
  const overviewMap = useMemo(() => {
    const map = {};
    (overview || []).forEach((item) => {
      map[item.team] = item;
    });
    return map;
  }, [overview]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return teams;
    return teams.filter((t) => t.name.toLowerCase().includes(q));
  }, [teams, search]);

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%" }}>
      {/* Search */}
      <div style={{ padding: "0 0 12px 0" }}>
        <input
          type="text"
          placeholder="Search teams..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{
            width: "100%",
            padding: "8px 12px",
            background: "#0d1117",
            border: "1px solid #30363d",
            borderRadius: "6px",
            color: "#e6edf3",
            fontSize: "13px",
            outline: "none",
            boxSizing: "border-box",
          }}
          onFocus={(e) => (e.target.style.borderColor = "#C5A028")}
          onBlur={(e) => (e.target.style.borderColor = "#30363d")}
        />
      </div>

      {/* List */}
      <div
        style={{
          maxHeight: "calc(100vh - 200px)",
          overflowY: "auto",
          display: "flex",
          flexDirection: "column",
          gap: "2px",
        }}
      >
        {filtered.length === 0 && (
          <p style={{ color: "#8b949e", fontSize: "13px", fontStyle: "italic", padding: "8px 0" }}>
            No teams match "{search}".
          </p>
        )}
        {filtered.map((team) => {
          const data = overviewMap[team.name];
          const isSelected = selectedTeam?.name === team.name;
          const label = data ? labelFromScore(data.avg_score) : "neutral";
          // Use timeline from overview if available (not typically there, so skip sparkline gracefully)
          const sparkData = data?.timeline || null;

          return (
            <button
              key={team.name}
              onClick={() => onSelectTeam(team)}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "10px",
                padding: "10px 12px",
                background: isSelected ? "#21262d" : "transparent",
                border: isSelected ? "1px solid #C5A028" : "1px solid transparent",
                borderRadius: "6px",
                cursor: "pointer",
                textAlign: "left",
                width: "100%",
                transition: "background 0.1s",
              }}
              onMouseOver={(e) => {
                if (!isSelected) e.currentTarget.style.background = "#161b22";
              }}
              onMouseOut={(e) => {
                if (!isSelected) e.currentTarget.style.background = "transparent";
              }}
            >
              {/* Flag */}
              <span style={{ fontSize: "20px", flexShrink: 0, lineHeight: 1 }}>
                {team.flag_emoji}
              </span>

              {/* Name + pill */}
              <div style={{ flex: 1, minWidth: 0 }}>
                <div
                  style={{
                    color: isSelected ? "#C5A028" : "#e6edf3",
                    fontSize: "13px",
                    fontWeight: isSelected ? 600 : 400,
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                >
                  {team.name}
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "6px", marginTop: "3px" }}>
                  <SentimentPill label={label} />
                  {data && (
                    <span style={{ color: "#6e7681", fontSize: "11px" }}>
                      {data.total_count} posts
                    </span>
                  )}
                </div>
              </div>

              {/* Sparkline */}
              {sparkData && sparkData.length > 0 ? (
                <div style={{ flexShrink: 0 }}>
                  <Sparkline data={sparkData} />
                </div>
              ) : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}
