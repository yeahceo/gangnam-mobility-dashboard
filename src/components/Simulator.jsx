import { useState, useMemo } from "react";
import { motion } from "framer-motion";

const DEV_TYPES = [
  {
    label: "복합쇼핑몰",
    icon: "🏬",
    ref: { purposeKey: "쇼핑", ageKey: "20_39", transportKey: "지하철" },
    desc: "쇼핑 목적 이동 비율이 높은 유사 동과 비교",
  },
  {
    label: "오피스",
    icon: "🏢",
    ref: { purposeKey: "출근", ageKey: "40_59", transportKey: "지하철" },
    desc: "출근 이동 비율이 높은 유사 동과 비교",
  },
  {
    label: "호텔/관광",
    icon: "🏨",
    ref: { purposeKey: "관광", ageKey: "20_39", transportKey: "차량" },
    desc: "외국인 비율이 높은 유사 동과 비교",
  },
  {
    label: "주거단지",
    icon: "🏘",
    ref: { purposeKey: "귀가", ageKey: "40_59", transportKey: "차량" },
    desc: "귀가 이동 비율이 높은 유사 동과 비교",
  },
];

function getSimilar(dongs, devType) {
  const { purposeKey, ageKey } = devType.ref;
  return [...dongs].sort((a, b) => {
    const scoreA = (a.purpose?.[purposeKey] || 0) / (a.total || 1)
      + (a.age?.[ageKey] || 0) / (Object.values(a.age || {}).reduce((s, v) => s + v, 0) || 1);
    const scoreB = (b.purpose?.[purposeKey] || 0) / (b.total || 1)
      + (b.age?.[ageKey] || 0) / (Object.values(b.age || {}).reduce((s, v) => s + v, 0) || 1);
    return scoreB - scoreA;
  })[0];
}

function Delta({ label, before, after, unit = "" }) {
  const diff = after - before;
  const pct = before ? ((diff / before) * 100).toFixed(0) : "—";
  const pos = diff > 0;
  return (
    <div className="card" style={{ marginBottom: 8 }}>
      <div style={{ fontSize: 10, color: "var(--text-sub)", marginBottom: 6 }}>{label}</div>
      <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
        <div style={{ flex: 1, textAlign: "center" }}>
          <div style={{ fontSize: 9, color: "var(--text-sub)", marginBottom: 2 }}>현재</div>
          <div style={{ fontSize: 14, fontWeight: 600 }}>{before.toLocaleString()}{unit}</div>
        </div>
        <div style={{ fontSize: 18, color: "var(--text-sub)" }}>→</div>
        <div style={{ flex: 1, textAlign: "center" }}>
          <div style={{ fontSize: 9, color: "var(--text-sub)", marginBottom: 2 }}>개발 후 예상</div>
          <div style={{ fontSize: 14, fontWeight: 600, color: pos ? "#34d399" : "#f87171" }}>{after.toLocaleString()}{unit}</div>
        </div>
        <div style={{
          padding: "2px 8px", borderRadius: 10,
          background: pos ? "rgba(52,211,153,0.15)" : "rgba(248,113,113,0.15)",
          color: pos ? "#34d399" : "#f87171", fontSize: 11, fontWeight: 700,
        }}>
          {pos ? "+" : ""}{pct}%
        </div>
      </div>
    </div>
  );
}

export default function Simulator({ dongs, selectedDong, onSelectDong }) {
  const [devType, setDevType] = useState(0);

  const similar = useMemo(() => {
    if (!dongs?.length) return null;
    return getSimilar(dongs.filter(d => d.code !== selectedDong?.code), DEV_TYPES[devType]);
  }, [dongs, devType, selectedDong]);

  return (
    <div>
      <div style={{ fontSize: 11, color: "var(--text-sub)", marginBottom: 10 }}>개발 유형 선택</div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6, marginBottom: 20 }}>
        {DEV_TYPES.map((t, i) => (
          <button
            key={i}
            onClick={() => setDevType(i)}
            style={{
              padding: "10px 8px", borderRadius: 12, border: "1px solid",
              borderColor: devType === i ? "var(--accent2)" : "var(--glass-border)",
              background: devType === i ? "rgba(129,140,248,0.15)" : "var(--glass-bg-card)",
              color: devType === i ? "var(--accent2)" : "var(--text-sub)",
              fontSize: 11, cursor: "pointer", transition: "all 0.2s", textAlign: "center",
            }}
          >
            <div style={{ fontSize: 18, marginBottom: 4 }}>{t.icon}</div>
            <div>{t.label}</div>
          </button>
        ))}
      </div>

      {!selectedDong ? (
        <div style={{ textAlign: "center", color: "var(--text-sub)", fontSize: 12, padding: "20px 0" }}>
          지도에서 개발 예정 행정동을 선택하세요
        </div>
      ) : !similar ? null : (
        <motion.div
          key={`${selectedDong.code}-${devType}`}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
        >
          <div className="card" style={{ marginBottom: 16, borderColor: "rgba(129,140,248,0.3)" }}>
            <div style={{ fontSize: 10, color: "var(--text-sub)", marginBottom: 4 }}>분석 기준</div>
            <div style={{ fontSize: 12 }}>
              <span style={{ color: "var(--accent2)", fontWeight: 600 }}>{selectedDong.name}</span>
              <span style={{ color: "var(--text-sub)" }}>에 {DEV_TYPES[devType].label} 개발 시</span>
            </div>
            <div style={{ fontSize: 10, color: "var(--text-sub)", marginTop: 4 }}>
              유사 사례: {similar.name} 기준 비교 · {DEV_TYPES[devType].desc}
            </div>
          </div>

          <div style={{ fontSize: 10, color: "var(--text-sub)", marginBottom: 8 }}>예상 변화</div>

          <Delta
            label="총 유동인구 (연간)"
            before={selectedDong.total || 0}
            after={Math.round((selectedDong.total || 0) * (similar.total / (selectedDong.total || 1)) * 0.4 + (selectedDong.total || 0) * 0.6)}
          />
          <Delta
            label={`주요 연령대 (${DEV_TYPES[devType].ref.ageKey.replace("_", "~")}세)`}
            before={selectedDong.age?.[DEV_TYPES[devType].ref.ageKey] || 0}
            after={Math.round((selectedDong.age?.[DEV_TYPES[devType].ref.ageKey] || 0) + (similar.age?.[DEV_TYPES[devType].ref.ageKey] || 0) * 0.3)}
          />
          <Delta
            label={`${DEV_TYPES[devType].ref.purposeKey} 이동`}
            before={selectedDong.purpose?.[DEV_TYPES[devType].ref.purposeKey] || 0}
            after={Math.round((selectedDong.purpose?.[DEV_TYPES[devType].ref.purposeKey] || 0) + (similar.purpose?.[DEV_TYPES[devType].ref.purposeKey] || 0) * 0.4)}
          />

          <div className="card" style={{ marginTop: 12, borderColor: "rgba(52,211,153,0.2)", background: "rgba(52,211,153,0.05)" }}>
            <div style={{ fontSize: 10, color: "#34d399", marginBottom: 4 }}>참고 사항</div>
            <div style={{ fontSize: 10, color: "var(--text-sub)", lineHeight: 1.6 }}>
              유사 사례({similar.name}) 기반 통계적 추정입니다. 실제 개발 규모·접근성·경쟁 시설에 따라 달라질 수 있습니다.
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
}
