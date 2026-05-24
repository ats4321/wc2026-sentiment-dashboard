import React from "react";

const STYLES = {
  positive: {
    background: "#1a4a2e",
    color: "#2ea043",
    border: "1px solid #2ea043",
    label: "Positive",
  },
  negative: {
    background: "#4a1a1a",
    color: "#da3633",
    border: "1px solid #da3633",
    label: "Negative",
  },
  neutral: {
    background: "#2a2d33",
    color: "#8b949e",
    border: "1px solid #6e7681",
    label: "Neutral",
  },
};

export default function SentimentPill({ label }) {
  const style = STYLES[label] || STYLES.neutral;
  return (
    <span
      style={{
        display: "inline-block",
        padding: "2px 8px",
        borderRadius: "12px",
        fontSize: "11px",
        fontWeight: 600,
        letterSpacing: "0.3px",
        background: style.background,
        color: style.color,
        border: style.border,
        whiteSpace: "nowrap",
      }}
    >
      {style.label}
    </span>
  );
}
