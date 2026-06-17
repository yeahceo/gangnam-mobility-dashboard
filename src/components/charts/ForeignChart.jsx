import { useState } from "react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from "recharts";

const COUNTRY_COLORS = ["#38bdf8","#818cf8","#34d399","#fb923c","#f472b6","#a78bfa","#64748b"];

export default function ForeignChart({ nationality, foreignCountry }) {
  const [showCountry, setShowCountry] = useState(false);
  if (!nationality) return null;

  const domestic = nationality.domestic || 0;
  const foreign  = nationality.foreign  || 0;
  const total    = domestic + foreign || 1;
  const ratio    = ((foreign / total) * 100).toFixed(1);

  const countries = Object.entries(foreignCountry || {})
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 6);

  return (
    <div>
      {/* 내국인 / 외국인 비율 바 */}
      <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:10 }}>
        <div style={{ flex:1, height:10, borderRadius:5, overflow:"hidden", background:"rgba(255,255,255,0.08)" }}>
          <div style={{
            width:`${(domestic/total)*100}%`, height:"100%",
            background:"linear-gradient(90deg,#38bdf8,#818cf8)",
            borderRadius:5,
          }} />
        </div>
        <span style={{ fontSize:11, color:"var(--text-sub)", whiteSpace:"nowrap" }}>
          내국인 {((domestic/total)*100).toFixed(0)}%
          <span style={{ color:"var(--accent)", marginLeft:8 }}>외국인 {ratio}%</span>
        </span>
      </div>

      {/* 국가별 버튼 */}
      {countries.length > 0 && (
        <button onClick={() => setShowCountry(v => !v)} style={{
          fontSize:10, padding:"2px 10px", borderRadius:8, marginBottom:8,
          border:"1px solid rgba(255,255,255,0.15)", background:"transparent",
          color:"var(--text-sub)", cursor:"pointer",
        }}>
          {showCountry ? "접기" : "국가별 구성 보기"}
        </button>
      )}

      {showCountry && countries.length > 0 && (
        <ResponsiveContainer width="100%" height={countries.length * 22 + 8}>
          <BarChart data={countries} layout="vertical" barCategoryGap="20%">
            <XAxis type="number" hide />
            <YAxis type="category" dataKey="name" tick={{ fill:"rgba(255,255,255,0.5)", fontSize:10 }} tickLine={false} axisLine={false} width={52} />
            <Tooltip
              contentStyle={{ background:"rgba(13,17,23,0.9)", border:"1px solid rgba(255,255,255,0.12)", borderRadius:8, fontSize:11 }}
              formatter={v => [v.toLocaleString(), "이동인구"]}
              cursor={{ fill:"rgba(255,255,255,0.04)" }}
            />
            <Bar dataKey="value" radius={[0,3,3,0]}>
              {countries.map((_,i) => <Cell key={i} fill={COUNTRY_COLORS[i % COUNTRY_COLORS.length]} />)}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
