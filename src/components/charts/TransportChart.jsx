import { useState } from "react";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from "recharts";

const COLORS = { 지하철: "#38bdf8", 차량: "#818cf8", 도보: "#34d399", 일반버스: "#fb923c", 광역버스: "#f472b6", 기타: "#64748b" };

export default function TransportChart({ transport }) {
  const [selected, setSelected] = useState(undefined);
  if (!transport) return null;

  const data = Object.entries(transport)
    .map(([k, v]) => ({ name: k, value: v }))
    .filter(d => d.value > 0)
    .sort((a, b) => b.value - a.value);
  const total = data.reduce((s, d) => s + d.value, 0);

  const handleClick = (entry) => {
    setSelected(prev => prev === entry.name ? undefined : entry.name);
  };

  return (
    <ResponsiveContainer width="100%" height={240}>
      <PieChart>
        <Pie
          data={data}
          cx="50%" cy="50%"
          innerRadius={54} outerRadius={81}
          dataKey="value"
          paddingAngle={2}
          stroke="none"
          onClick={handleClick}
          style={{ cursor: "pointer" }}
        >
          {data.map((d, i) => (
            <Cell
              key={i}
              fill={COLORS[d.name] || "#64748b"}
              opacity={selected === undefined || selected === d.name ? 1 : 0.08}
            />
          ))}
        </Pie>
        <Tooltip
          contentStyle={{ background: "rgba(13,17,23,0.9)", border: "1px solid rgba(255,255,255,0.12)", borderRadius: 8, fontSize: 11 }}
          formatter={(v, n) => [`${((v / total) * 100).toFixed(1)}%`, n]}
        />
        <Legend iconSize={8} iconType="circle" wrapperStyle={{ fontSize: 10, color: "rgba(255,255,255,0.6)" }} />
      </PieChart>
    </ResponsiveContainer>
  );
}
