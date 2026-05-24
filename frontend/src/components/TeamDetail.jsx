import React from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import TopPosts from "./TopPosts.jsx";

const PIE_COLORS = {
  positive: "#2ea043",
  neutral: "#6e7681",
  negative: "#da3633",
};

function formatHour(isoStr) {
  if (!isoStr) return "";
  const d = new Date(isoStr);
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false });
}

function StatCard({ label, value }) {
  return (
    <div
      style={{
        background: "#0d1117",
        border: "1px solid #30363d",
        borderRadius: "8px",
        padding: "16px 20px",
        flex: 1,
        minWidth: "100px",
      }}
    >
      <div style={{ color: "#8b949e", fontSize: "11px", textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: "6px" }}>
        {label}
      </div>
      <div style={{ color: "#e6edf3", fontSize: "22px", fontWeight: 700 }}>{value}</div>
    </div>
  );
}

export default function TeamDetail({ team, sentiment }) {
  if (!team) return null;

  if (!sentiment) {
    return (
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "300px" }}>
        <div style={{ color: "#8b949e", fontSize: "14px" }}>Loading sentiment data...</div>
      </div>
    );
  }

  const pieData = [
    { name: "Positive", value: sentiment.positive_pct || 0 },
    { name: "Neutral", value: sentiment.neutral_pct || 0 },
    { name: "Negative", value: sentiment.negative_pct || 0 },
  ].filter((d) => d.value > 0);

  const scoreColor =
    sentiment.avg_score > 0.05
      ? "#2ea043"
      : sentiment.avg_score < -0.05
      ? "#da3633"
      : "#8b949e";

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
        <span style={{ fontSize: "36px", lineHeight: 1 }}>{team.flag_emoji}</span>
        <div>
          <h2 style={{ margin: 0, color: "#e6edf3", fontSize: "22px", fontWeight: 700 }}>
            {team.name}
          </h2>
          <span
            style={{
              display: "inline-block",
              padding: "2px 8px",
              borderRadius: "12px",
              background: "#21262d",
              color: "#8b949e",
              fontSize: "11px",
              fontWeight: 600,
              border: "1px solid #30363d",
              marginTop: "4px",
            }}
          >
            {team.confederation}
          </span>
        </div>
      </div>

      {/* Stat cards */}
      <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
        <StatCard
          label="Avg Score"
          value={
            <span style={{ color: scoreColor }}>
              {sentiment.avg_score >= 0 ? "+" : ""}
              {sentiment.avg_score.toFixed(3)}
            </span>
          }
        />
        <StatCard
          label="Positive"
          value={<span style={{ color: "#2ea043" }}>{sentiment.positive_pct.toFixed(1)}%</span>}
        />
        <StatCard
          label="Posts"
          value={sentiment.total_count.toLocaleString()}
        />
      </div>

      {/* No data message */}
      {sentiment.total_count === 0 && (
        <div
          style={{
            background: "#161b22",
            border: "1px solid #30363d",
            borderRadius: "8px",
            padding: "24px",
            textAlign: "center",
            color: "#8b949e",
            fontStyle: "italic",
          }}
        >
          No data available yet — run the scraper to collect posts for {team.name}.
        </div>
      )}

      {/* Hourly line chart */}
      {sentiment.timeline && sentiment.timeline.length > 0 && (
        <div
          style={{
            background: "#161b22",
            border: "1px solid #30363d",
            borderRadius: "8px",
            padding: "16px",
          }}
        >
          <h3 style={{ margin: "0 0 12px 0", color: "#8b949e", fontSize: "12px", textTransform: "uppercase", letterSpacing: "0.5px" }}>
            Sentiment Over Time (24h)
          </h3>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={sentiment.timeline} margin={{ top: 5, right: 10, bottom: 5, left: -10 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#21262d" />
              <XAxis
                dataKey="hour"
                tickFormatter={formatHour}
                tick={{ fill: "#8b949e", fontSize: 11 }}
                axisLine={{ stroke: "#30363d" }}
                tickLine={false}
              />
              <YAxis
                domain={[-1, 1]}
                tick={{ fill: "#8b949e", fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                contentStyle={{ background: "#161b22", border: "1px solid #30363d", borderRadius: "6px" }}
                labelStyle={{ color: "#8b949e", fontSize: "11px" }}
                itemStyle={{ color: "#C5A028" }}
                labelFormatter={formatHour}
                formatter={(val) => [val.toFixed(4), "Avg Score"]}
              />
              <ReferenceLine y={0} stroke="#8b949e" strokeDasharray="4 4" />
              <Line
                type="monotone"
                dataKey="avg_score"
                stroke="#C5A028"
                strokeWidth={2}
                dot={{ fill: "#C5A028", r: 3 }}
                activeDot={{ r: 5 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Pie chart */}
      {pieData.length > 0 && (
        <div
          style={{
            background: "#161b22",
            border: "1px solid #30363d",
            borderRadius: "8px",
            padding: "16px",
          }}
        >
          <h3 style={{ margin: "0 0 12px 0", color: "#8b949e", fontSize: "12px", textTransform: "uppercase", letterSpacing: "0.5px" }}>
            Sentiment Breakdown
          </h3>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie
                data={pieData}
                cx="50%"
                cy="45%"
                outerRadius={75}
                dataKey="value"
                label={({ name, value }) => `${name} ${value.toFixed(1)}%`}
                labelLine={false}
              >
                {pieData.map((entry) => (
                  <Cell
                    key={entry.name}
                    fill={PIE_COLORS[entry.name.toLowerCase()] || "#6e7681"}
                  />
                ))}
              </Pie>
              <Legend
                formatter={(value) => (
                  <span style={{ color: "#8b949e", fontSize: "12px" }}>{value}</span>
                )}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Top posts */}
      {sentiment.top_posts && sentiment.top_posts.length > 0 && (
        <div
          style={{
            background: "#161b22",
            border: "1px solid #30363d",
            borderRadius: "8px",
            padding: "16px",
          }}
        >
          <h3 style={{ margin: "0 0 12px 0", color: "#8b949e", fontSize: "12px", textTransform: "uppercase", letterSpacing: "0.5px" }}>
            Top Posts by Upvotes
          </h3>
          <TopPosts posts={sentiment.top_posts} />
        </div>
      )}
    </div>
  );
}
