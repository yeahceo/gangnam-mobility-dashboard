import { useMemo } from "react";
import { motion } from "framer-motion";
import HourChart from "./charts/HourChart";
import AgeChart from "./charts/AgeChart";
import PurposeChart from "./charts/PurposeChart";
import TransportChart from "./charts/TransportChart";

const ITEM = {
  hidden: { opacity:0, y:10, filter:"blur(4px)" },
  show:   (i) => ({ opacity:1, y:0, filter:"blur(0px)", transition:{ delay:i*0.06, duration:0.45, ease:[0.25,0.46,0.45,0.94] } }),
};

function KPI({ label, value, sub }) {
  return (
    <div className="card" style={{ flex:1 }}>
      <div style={{ fontSize:10, color:"var(--text-sub)", marginBottom:4 }}>{label}</div>
      <div style={{ fontSize:20, fontWeight:700, color:"var(--accent)", letterSpacing:"-0.01em" }}>{value}</div>
      {sub && <div style={{ fontSize:10, color:"var(--text-sub)", marginTop:2 }}>{sub}</div>}
    </div>
  );
}

function Section({ title, children }) {
  return (
    <div style={{ marginBottom:18 }}>
      <div style={{ fontSize:10, color:"var(--text-sub)", textTransform:"uppercase", letterSpacing:"0.12em", marginBottom:8 }}>{title}</div>
      {children}
    </div>
  );
}

// ── 전체 강남구 개요 ────────────────────────────────────────────────────────────
function Overview({ dongs }) {
  const stats = useMemo(() => {
    if (!dongs?.length) return null;
    const totalPop  = dongs.reduce((s,d) => s + (d.total||0), 0);
    const sumHour   = Array(24).fill(0);
    const sumPurp   = {};
    const sumAge    = { "0_19":0, "20_39":0, "40_59":0, "60plus":0 };
    let   totalFor  = 0;

    dongs.forEach(d => {
      d.hour?.forEach((v,i) => { sumHour[i] += v; });
      Object.entries(d.purpose||{}).forEach(([k,v]) => { sumPurp[k] = (sumPurp[k]||0)+v; });
      Object.keys(sumAge).forEach(k => { sumAge[k] += d.age?.[k]||0; });
      totalFor += d.nationality?.foreign||0;
    });

    const sorted   = [...dongs].sort((a,b) => (b.total||0)-(a.total||0));
    const peakHour = sumHour.indexOf(Math.max(...sumHour));
    const topPurp  = Object.entries(sumPurp).sort((a,b)=>b[1]-a[1])[0]?.[0];

    return { totalPop, sumHour, sumPurp, sumAge, totalFor, sorted, peakHour, topPurp };
  }, [dongs]);

  if (!stats) return null;

  return (
    <motion.div initial="hidden" animate="show">
      <motion.div custom={0} variants={ITEM}>
        <div style={{ fontSize:18, fontWeight:700, marginBottom:2 }}>강남구 전체 현황</div>
        <div style={{ fontSize:11, color:"var(--text-sub)", marginBottom:16 }}>행정동을 클릭하면 상세 리포트를 볼 수 있어요</div>
      </motion.div>

      <motion.div custom={1} variants={ITEM}>
        <Section title="핵심 지표">
          <div style={{ display:"flex", gap:8, marginBottom:8 }}>
            <KPI label="강남구 총 이동" value={(stats.totalPop/1e6).toFixed(1)+"M"} sub="내부 이동 합계" />
            <KPI label="외국인 이동" value={(stats.totalFor/1e4).toFixed(0)+"만"} sub="단기체류 기준" />
          </div>
          <div style={{ display:"flex", gap:8 }}>
            <KPI label="피크 시간" value={`${stats.peakHour}시`} sub="강남구 전체 기준" />
            <KPI label="주요 목적" value={stats.topPurp||"—"} sub="가장 많은 이동 목적" />
          </div>
        </Section>
      </motion.div>

      <motion.div custom={2} variants={ITEM}>
        <Section title="시간대별 이동 (전체)">
          <HourChart hour={stats.sumHour} />
        </Section>
      </motion.div>

      <motion.div custom={3} variants={ITEM}>
        <Section title="연령대 구성 (전체)">
          <AgeChart age={stats.sumAge} />
        </Section>
      </motion.div>

      <motion.div custom={4} variants={ITEM}>
        <Section title="이동 목적 (전체)">
          <PurposeChart purpose={stats.sumPurp} />
        </Section>
      </motion.div>

      <motion.div custom={5} variants={ITEM}>
        <Section title="유동인구 상위 행정동">
          {stats.sorted.slice(0,8).map((d,i) => {
            const maxT = stats.sorted[0].total||1;
            return (
              <div key={d.code} className="card" style={{ display:"flex", alignItems:"center", gap:10, marginBottom:6 }}>
                <div style={{ width:20, textAlign:"center", fontSize:11, color:i<3?"var(--accent)":"var(--text-sub)", fontWeight:700 }}>{i+1}</div>
                <div style={{ flex:1 }}>
                  <div style={{ fontSize:12, fontWeight:i<3?600:400 }}>{d.name}</div>
                  <div style={{ width:"100%", height:3, borderRadius:2, background:"rgba(255,255,255,0.07)", marginTop:4 }}>
                    <div style={{ width:`${(d.total/maxT)*100}%`, height:"100%", borderRadius:2, background:"var(--accent)", opacity:0.6 }} />
                  </div>
                </div>
                <div style={{ fontSize:11, color:"var(--text-sub)", flexShrink:0 }}>{(d.total/1e4).toFixed(0)}만</div>
              </div>
            );
          })}
        </Section>
      </motion.div>
    </motion.div>
  );
}

// ── 개별 행정동 리포트 ──────────────────────────────────────────────────────────
export default function DistrictReport({ dong, dongs }) {
  if (!dong) return <Overview dongs={dongs} />;

  const foreignRatio = dong.nationality
    ? ((dong.nationality.foreign / (dong.nationality.domestic + dong.nationality.foreign)) * 100).toFixed(1)
    : "—";
  const peakHour = dong.hour ? dong.hour.indexOf(Math.max(...dong.hour)) : null;
  const weekendRatio = dong.total ? ((dong.weekend / dong.total) * 100).toFixed(0) : "—";
  const topPurpose   = dong.purpose ? Object.entries(dong.purpose).sort((a,b)=>b[1]-a[1])[0]?.[0] : "—";

  return (
    <motion.div initial="hidden" animate="show" key={dong.code}>
      <motion.div custom={0} variants={ITEM}>
        <div style={{ fontSize:20, fontWeight:700, marginBottom:2 }}>{dong.name}</div>
        <div style={{ fontSize:11, color:"var(--text-sub)", marginBottom:16 }}>강남구 상권 리포트</div>
      </motion.div>

      <motion.div custom={1} variants={ITEM}>
        <Section title="핵심 지표">
          <div style={{ display:"flex", gap:8, marginBottom:8 }}>
            <KPI label="총 이동인구" value={dong.total ? (dong.total/1e4).toFixed(0)+"만" : "—"} sub="강남 내부 이동" />
            <KPI label="외국인 비율" value={foreignRatio+"%"} sub="단기체류 기준" />
          </div>
          <div style={{ display:"flex", gap:8 }}>
            <KPI label="피크 시간" value={peakHour!=null ? `${peakHour}시` : "—"} sub="가장 많은 이동" />
            <KPI label="주말 비율" value={weekendRatio+"%"} sub={`주요 목적: ${topPurpose}`} />
          </div>
        </Section>
      </motion.div>

      <motion.div custom={2} variants={ITEM}>
        <Section title="시간대별 이동">
          <HourChart hour={dong.hour} />
        </Section>
      </motion.div>

      <motion.div custom={3} variants={ITEM}>
        <Section title="연령대 구성">
          <AgeChart age={dong.age} />
        </Section>
      </motion.div>

      <motion.div custom={4} variants={ITEM}>
        <Section title="이동 목적">
          <PurposeChart purpose={dong.purpose} />
        </Section>
      </motion.div>

      <motion.div custom={5} variants={ITEM}>
        <Section title="이동 수단">
          <TransportChart transport={dong.transport} />
        </Section>
      </motion.div>

      <motion.div custom={6} variants={ITEM}>
        <Section title="주요 목적지 TOP 5">
          {dong.top_dest?.slice(0,5).map((d,i) => (
            <div key={d.code} className="card" style={{ display:"flex", alignItems:"center", gap:10, marginBottom:6 }}>
              <div style={{ width:20, textAlign:"center", fontSize:11, color:"var(--accent)", fontWeight:700 }}>{i+1}</div>
              <div style={{ flex:1, fontSize:12 }}>{d.name}</div>
              <div style={{ fontSize:11, color:"var(--text-sub)" }}>{d.count.toLocaleString()}</div>
            </div>
          ))}
        </Section>
      </motion.div>
    </motion.div>
  );
}
