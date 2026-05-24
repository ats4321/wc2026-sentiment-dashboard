import React from "react";
import { LineChart, Line, ResponsiveContainer } from "recharts";

export default function Sparkline({ data }) {
  if (!data || data.length === 0) {
    return (
      <div
        style={{
          width: 80,
          height: 30,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: "#6e7681",
          fontSize: "10px",
        }}
      >
        —
      </div>
    );
  }

  const lastValue = data[data.length - 1]?.avg_score ?? 0;
  const lineColor = lastValue > 0 ? "#2ea043" : lastValue < 0 ? "#da3633" : "#6e7681";

  return (
    <div style={{ width: 80, height: 30 }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data}>
          <Line
            type="monotone"
            dataKey="avg_score"
            stroke={lineColor}
            strokeWidth={2}
            dot={false}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
