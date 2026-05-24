import React from "react";

function minutesAgo(date) {
  if (!date) return null;
  const diff = Math.floor((Date.now() - new Date(date).getTime()) / 60000);
  if (diff < 1) return "just now";
  if (diff === 1) return "1 min ago";
  return `${diff} min ago`;
}

export default function TrendingPanel({ trending, lastUpdated }) {
  const risers = trending?.risers || [];
  const fallers = trending?.fallers || [];
  const isEmpty = risers.length === 0 && fallers.length === 0;

  return (
    <div
      style={{
        background: "#161b22",
        border: "1px solid #30363d",
        borderRadius: "8px",
        padding: "12px 20px",
        marginBottom: "16px",
        display: "flex",
        alignItems: "center",
        gap: "32px",
        flexWrap: "wrap",
        minHeight: "52px",
      }}
    >
      <span
        style={{
          color: "#8b949e",
          fontSize: "12px",
          fontWeight: 600,
          textTransform: "uppercase",
          letterSpacing: "0.5px",
          whiteSpace: "nowrap",
        }}
      >
        Trending
      </span>

      {isEmpty ? (
        <span style={{ color: "#8b949e", fontSize: "13px", fontStyle: "italic" }}>
          No trending data yet — waiting for scraper to collect enough posts.
        </span>
      ) : (
        <>
          {/* Risers */}
          <div style={{ display: "flex", alignItems: "center", gap: "12px", flex: 1 }}>
            <span style={{ color: "#2ea043", fontSize: "12px", fontWeight: 700, whiteSpace: "nowrap" }}>
              Trending Up
            </span>
            <div style={{ display: "flex", gap: "16px", flexWrap: "wrap" }}>
              {risers.map((item) => (
                <span
                  key={item.team}
                  style={{
                    color: "#2ea043",
                    fontSize: "13px",
                    display: "flex",
                    alignItems: "center",
                    gap: "4px",
                  }}
                >
                  <span style={{ fontSize: "11px" }}>↑</span>
                  <strong>{item.team}</strong>
                  <span style={{ opacity: 0.8 }}>({item.delta >= 0 ? "+" : ""}{item.delta.toFixed(3)})</span>
                </span>
              ))}
            </div>
          </div>

          {/* Divider */}
          <div style={{ width: "1px", height: "24px", background: "#30363d", flexShrink: 0 }} />

          {/* Fallers */}
          <div style={{ display: "flex", alignItems: "center", gap: "12px", flex: 1 }}>
            <span style={{ color: "#da3633", fontSize: "12px", fontWeight: 700, whiteSpace: "nowrap" }}>
              Trending Down
            </span>
            <div style={{ display: "flex", gap: "16px", flexWrap: "wrap" }}>
              {fallers.map((item) => (
                <span
                  key={item.team}
                  style={{
                    color: "#da3633",
                    fontSize: "13px",
                    display: "flex",
                    alignItems: "center",
                    gap: "4px",
                  }}
                >
                  <span style={{ fontSize: "11px" }}>↓</span>
                  <strong>{item.team}</strong>
                  <span style={{ opacity: 0.8 }}>({item.delta.toFixed(3)})</span>
                </span>
              ))}
            </div>
          </div>
        </>
      )}

      {/* Timestamp */}
      <span
        style={{
          color: "#6e7681",
          fontSize: "11px",
          marginLeft: "auto",
          whiteSpace: "nowrap",
          flexShrink: 0,
        }}
      >
        {lastUpdated ? `Last updated ${minutesAgo(lastUpdated)}` : "Loading..."}
      </span>
    </div>
  );
}
