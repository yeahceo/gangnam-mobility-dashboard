import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from "recharts";

const COLORS = { 귀가: "#38bdf8", 출근: "#818cf8", 기타: "#64748b", 등교: "#34d399", 쇼핑: "#fb923c", 관광: "#f472b6", 병원: "#a78bfa" };

export default function PurposeChart({ purpose }) {
  if (!purpose) return null;
  const data = Object.entries(purpose)
    .map(([k, v]) => ({ name: k, v }))
    .sort((a, b) => b.v - a.v);

  return (
    <ResponsiveContainer width="100%" height={110}>
      <BarChart data={data} layout="vertical" barCategoryGap="18%">
        <XAxis type="number" hide />
        <YAxis type="category" dataKey="name" tick={{ fill: "rgba(255,255,255,0.55)", fontSize: 10 }} tickLine={false} axisLine={false} width={36} />
        <Tooltip
          contentStyle={{ background: "rgba(13,17,23,0.9)", border: "1px solid rgba(255,255,255,0.12)", borderRadius: 8, fontSize: 11 }}
          formatter={v => [v.toLocaleString(), "이동인구"]}
          cursor={{ fill: "rgba(255,255,255,0.04)" }}
        />
        <Bar dataKey="v" radius={[0, 3, 3, 0]}>
          {data.map((d, i) => <Cell key={i} fill={COLORS[d.name] || "#64748b"} />)}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
