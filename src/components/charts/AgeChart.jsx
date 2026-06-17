import { useState } from "react";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from "recharts";

const LABELS = { "0_19": "0~19세", "20_39": "20~39세", "40_59": "40~59세", "60plus": "60세+" };
const COLORS = ["#818cf8", "#38bdf8", "#34d399", "#fb923c"];

export default function AgeChart({ age }) {
  const [selected, setSelected] = useState(undefined);
  if (!age) return null;

  const data = Object.entries(LABELS).map(([k, name]) => ({ name, value: age[k] || 0 })).filter(d => d.value > 0);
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
              fill={COLORS[i % COLORS.length]}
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
