// 한 트랙 위에 시작/끝 두 핸들을 가진 범위 슬라이더
export default function DualRange({ min = 0, max = 23, start, end, onChange }) {
  const pct = (v) => ((v - min) / (max - min)) * 100;

  const setStart = (v) => onChange(Math.min(v, end), end);
  const setEnd   = (v) => onChange(start, Math.max(v, start));

  return (
    <div style={{ position: "relative", flex: 1, height: 18, display: "flex", alignItems: "center" }}>
      {/* 트랙 */}
      <div style={{
        position: "absolute", left: 0, right: 0, height: 3, borderRadius: 2,
        background: "rgba(255,255,255,0.15)",
      }} />
      {/* 선택 구간 */}
      <div style={{
        position: "absolute", height: 3, borderRadius: 2,
        left: `${pct(start)}%`, right: `${100 - pct(end)}%`,
        background: "var(--accent)",
      }} />
      {/* 시작 핸들 */}
      <input
        type="range" min={min} max={max} value={start}
        onChange={e => setStart(parseInt(e.target.value))}
        className="dual-range-input"
      />
      {/* 끝 핸들 */}
      <input
        type="range" min={min} max={max} value={end}
        onChange={e => setEnd(parseInt(e.target.value))}
        className="dual-range-input"
      />
    </div>
  );
}
