import { useState, useMemo } from "react";
import { motion } from "framer-motion";

const ITEM = {
  hidden: { opacity: 0, y: 8 },
  show: (i) => ({ opacity: 1, y: 0, transition: { delay: i * 0.05, duration: 0.4 } }),
};

const BIZ_PRESETS = [
  { label: "카페/음식점", ageKey: "20_39", purposeKey: "기타", foreignBonus: true },
  { label: "리테일/쇼핑", ageKey: "20_39", purposeKey: "쇼핑", foreignBonus: true },
  { label: "오피스/업무", ageKey: "40_59", purposeKey: "출근", foreignBonus: false },
  { label: "의료/클리닉", ageKey: "60plus", purposeKey: "병원", foreignBonus: false },
];

function score(dong, preset) {
  const age = dong.age || {};
  const total = Object.values(age).reduce((s, v) => s + v, 0) || 1;
  const ageScore = (age[preset.ageKey] || 0) / total;

  const purpose = dong.purpose || {};
  const purpTotal = Object.values(purpose).reduce((s, v) => s + v, 0) || 1;
  const purposeScore = (purpose[preset.purposeKey] || 0) / purpTotal;

  const nat = dong.nationality || {};
  const natTotal = (nat.domestic || 0) + (nat.foreign || 0) || 1;
  const foreignScore = preset.foreignBonus ? (nat.foreign || 0) / natTotal : 0;

  const popScore = Math.log1p(dong.total || 0) / Math.log1p(5e6);

  return ageScore * 0.3 + purposeScore * 0.3 + foreignScore * 0.15 + popScore * 0.25;
}

export default function LocationFinder({ dongs, onScores, onSelectDong }) {
  const [preset, setPreset] = useState(0);

  const ranked = useMemo(() => {
    if (!dongs?.length) return [];
    return dongs
      .map(d => ({ ...d, score: score(d, BIZ_PRESETS[preset]) }))
      .sort((a, b) => b.score - a.score);
  }, [dongs, preset]);

  useMemo(() => {
    if (!ranked.length) return;
    const max = ranked[0].score;
    const scoreMap = {};
    ranked.forEach(d => { scoreMap[d.code] = d.score / max; });
    onScores?.(scoreMap);
  }, [ranked]);

  return (
    <div>
      <div style={{ fontSize: 11, color: "var(--text-sub)", marginBottom: 10 }}>업종 선택</div>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 20 }}>
        {BIZ_PRESETS.map((p, i) => (
          <button
            key={i}
            onClick={() => setPreset(i)}
            style={{
              padding: "6px 14px", borderRadius: 20, border: "1px solid",
              borderColor: preset === i ? "var(--accent)" : "var(--glass-border)",
              background: preset === i ? "rgba(56,189,248,0.15)" : "transparent",
              color: preset === i ? "var(--accent)" : "var(--text-sub)",
              fontSize: 11, cursor: "pointer", transition: "all 0.2s",
            }}
          >
            {p.label}
          </button>
        ))}
      </div>

      <div style={{ fontSize: 11, color: "var(--text-sub)", marginBottom: 8 }}>추천 입지 순위</div>
      <motion.div initial="hidden" animate="show" key={preset}>
        {ranked.map((d, i) => (
          <motion.div
            key={d.code}
            custom={i}
            variants={ITEM}
            className="card"
            onClick={() => onSelectDong?.(d)}
            style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6, cursor: "pointer" }}
          >
            <div style={{
              width: 24, height: 24, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center",
              background: i < 3 ? "rgba(56,189,248,0.2)" : "transparent",
              border: `1px solid ${i < 3 ? "var(--accent)" : "var(--glass-border)"}`,
              fontSize: 10, fontWeight: 700, color: i < 3 ? "var(--accent)" : "var(--text-sub)", flexShrink: 0,
            }}>
              {i + 1}
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 13, fontWeight: i < 3 ? 600 : 400 }}>{d.name}</div>
              <div style={{ fontSize: 10, color: "var(--text-sub)", marginTop: 1 }}>
                이동인구 {d.total ? (d.total / 1e4).toFixed(0) + "만" : "—"}
              </div>
            </div>
            <div style={{ textAlign: "right" }}>
              <div style={{ fontSize: 12, fontWeight: 600, color: "var(--accent)" }}>
                {(d.score * 100).toFixed(0)}점
              </div>
              <div style={{ width: 48, height: 3, borderRadius: 2, background: "var(--glass-border)", marginTop: 4 }}>
                <div style={{ width: `${(d.score / ranked[0].score) * 100}%`, height: "100%", borderRadius: 2, background: "var(--accent)" }} />
              </div>
            </div>
          </motion.div>
        ))}
      </motion.div>
    </div>
  );
}
