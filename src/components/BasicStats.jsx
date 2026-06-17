import { motion } from "framer-motion";

const SEASON_ORDER = ["봄", "여름", "가을", "겨울"];
const SEASON_COLOR = { "봄": "#34d399", "여름": "#38bdf8", "가을": "#fb923c", "겨울": "#818cf8" };
const DIST_LABELS = ["1km 미만", "1~2km", "2~3km", "3~5km", "5km 이상"];

// 가로 막대 한 줄
function Bar({ label, pct, color, value }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 7 }}>
      <span style={{ fontSize: 12, color: "var(--text-sub)", minWidth: 64 }}>{label}</span>
      <div style={{ flex: 1, height: 7, borderRadius: 4, background: "rgba(255,255,255,0.06)", overflow: "hidden" }}>
        <motion.div
          initial={{ width: 0 }} animate={{ width: `${pct}%` }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          style={{ height: "100%", borderRadius: 4, background: color }}
        />
      </div>
      <span style={{ fontSize: 12, color: "var(--text)", fontWeight: 600, minWidth: 38, textAlign: "right" }}>
        {pct.toFixed(0)}%
      </span>
    </div>
  );
}

export function SeasonChart({ season }) {
  if (!season) return null;
  const total = Object.values(season).reduce((s, v) => s + v, 0) || 1;
  return (
    <div>
      {SEASON_ORDER.filter(s => season[s]).map(s => (
        <Bar key={s} label={s} pct={(season[s] / total) * 100} color={SEASON_COLOR[s]} />
      ))}
    </div>
  );
}

export function WeekSplit({ weekday, weekend }) {
  const total = (weekday || 0) + (weekend || 0) || 1;
  const wdPct = ((weekday || 0) / total) * 100;
  const wePct = ((weekend || 0) / total) * 100;
  return (
    <div>
      <div style={{ display: "flex", height: 28, borderRadius: 8, overflow: "hidden", marginBottom: 8 }}>
        <motion.div initial={{ width: 0 }} animate={{ width: `${wdPct}%` }} transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          style={{ background: "var(--accent)", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <span style={{ fontSize: 11, fontWeight: 700, color: "#0d1117" }}>{wdPct.toFixed(0)}%</span>
        </motion.div>
        <motion.div initial={{ width: 0 }} animate={{ width: `${wePct}%` }} transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1], delay: 0.1 }}
          style={{ background: "var(--accent2)", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <span style={{ fontSize: 11, fontWeight: 700, color: "#0d1117" }}>{wePct.toFixed(0)}%</span>
        </motion.div>
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "var(--text-sub)" }}>
        <span><span style={{ color: "var(--accent)" }}>●</span> 평일 {(weekday || 0).toLocaleString()}</span>
        <span><span style={{ color: "var(--accent2)" }}>●</span> 주말 {(weekend || 0).toLocaleString()}</span>
      </div>
    </div>
  );
}

export function DistChart({ buckets }) {
  if (!buckets?.length) return null;
  const total = buckets.reduce((s, v) => s + v, 0) || 1;
  const max = Math.max(...buckets, 1);
  return (
    <div>
      {buckets.map((v, i) => (
        <Bar key={i} label={DIST_LABELS[i]} pct={(v / total) * 100}
          color={`rgba(56,189,248,${0.35 + (v / max) * 0.55})`} value={v} />
      ))}
    </div>
  );
}
