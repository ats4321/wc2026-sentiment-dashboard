import React from "react";
import SentimentPill from "./SentimentPill.jsx";

function labelFromScore(score) {
  if (score > 0.05) return "positive";
  if (score < -0.05) return "negative";
  return "neutral";
}

export default function TopPosts({ posts }) {
  if (!posts || posts.length === 0) {
    return (
      <p style={{ color: "#8b949e", fontStyle: "italic", fontSize: "13px" }}>
        No posts available yet.
      </p>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
      {posts.slice(0, 5).map((post, idx) => {
        const label = labelFromScore(post.compound_score);
        const excerpt =
          post.excerpt.length > 280 ? post.excerpt.slice(0, 277) + "..." : post.excerpt;

        return (
          <div
            key={idx}
            style={{
              background: "#0d1117",
              border: "1px solid #30363d",
              borderRadius: "6px",
              padding: "10px 14px",
              display: "flex",
              flexDirection: "column",
              gap: "6px",
            }}
          >
            <p
              style={{
                margin: 0,
                fontSize: "13px",
                lineHeight: "1.5",
                color: "#e6edf3",
              }}
            >
              {excerpt}
            </p>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "10px",
                flexWrap: "wrap",
              }}
            >
              <SentimentPill label={label} />
              <span style={{ color: "#8b949e", fontSize: "12px" }}>
                ▲ {post.upvotes.toLocaleString()} upvotes
              </span>
              <span style={{ color: "#4d9cf8", fontSize: "12px", marginLeft: "auto" }}>
                {post.source_url ? (
                  <a
                    href={post.source_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: "#4d9cf8", textDecoration: "none" }}
                    onMouseOver={(e) => (e.target.style.textDecoration = "underline")}
                    onMouseOut={(e) => (e.target.style.textDecoration = "none")}
                  >
                    View on Reddit →
                  </a>
                ) : null}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
