import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from "recharts";

const HOURS = Array.from({ length: 24 }, (_, i) => i);

export default function HourChart({ hour, rangeStart, rangeEnd, onBarClick }) {
  if (!hour?.length) return null;
  const max = Math.max(...hour);
  const data = HOURS.map(h => ({ h: h < 10 ? `0${h}` : String(h), v: hour[h] || 0, idx: h }));
  const hasRange = rangeStart !== undefined && rangeEnd !== undefined;

  return (
    <ResponsiveContainer width="100%" height={100}>
      <BarChart data={data} barCategoryGap="10%">
        <XAxis dataKey="h" tick={{ fill: "rgba(255,255,255,0.35)", fontSize: 9 }} tickLine={false} axisLine={false} interval={5} />
        <YAxis hide />
        <Tooltip
          contentStyle={{ background: "rgba(13,17,23,0.9)", border: "1px solid rgba(255,255,255,0.12)", borderRadius: 8, fontSize: 11 }}
          labelFormatter={l => `${l}시`}
          formatter={v => [v.toLocaleString(), "이동인구"]}
          cursor={{ fill: "rgba(255,255,255,0.06)" }}
        />
        <Bar dataKey="v" radius={[2, 2, 0, 0]} onClick={(d) => onBarClick?.(d.idx)} style={{ cursor: onBarClick ? "pointer" : "default" }}>
          {data.map((d, i) => {
            const inRange = hasRange && i >= rangeStart && i <= rangeEnd;
            const dimmed = hasRange && !inRange;
            const base = d.v === max ? "#38bdf8" : `rgba(56,189,248,${0.2 + (d.v / max) * 0.55})`;
            return (
              <Cell
                key={i}
                fill={inRange ? "#38bdf8" : base}
                opacity={dimmed ? 0.22 : 1}
              />
            );
          })}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
