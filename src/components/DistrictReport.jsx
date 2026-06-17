import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import HourChart from "./charts/HourChart";
import AgeChart from "./charts/AgeChart";
import PurposeChart from "./charts/PurposeChart";
import TransportChart from "./charts/TransportChart";
import ForeignChart from "./charts/ForeignChart";
import DualRange from "./DualRange";

const ITEM = {
  hidden: { opacity:0, y:10, filter:"blur(4px)" },
  show:   (i) => ({ opacity:1, y:0, filter:"blur(0px)", transition:{ delay:i*0.06, duration:0.45, ease:[0.25,0.46,0.45,0.94] } }),
};

function KPI({ label, value, sub }) {
  return (
    <div className="card" style={{ flex:1 }}>
      <div style={{ fontSize:13, color:"var(--text-sub)", marginBottom:5 }}>{label}</div>
      <div style={{ fontSize:26, fontWeight:700, color:"var(--accent)", letterSpacing:"-0.01em" }}>{value}</div>
      {sub && <div style={{ fontSize:12, color:"var(--text-sub)", marginTop:3 }}>{sub}</div>}
    </div>
  );
}

function Section({ title, children }) {
  return (
    <div style={{ marginBottom:20 }}>
      <div style={{ fontSize:12, color:"var(--text-sub)", textTransform:"uppercase", letterSpacing:"0.12em", marginBottom:10 }}>{title}</div>
      {children}
    </div>
  );
}

function Overview({ dongs }) {
  const [timeStart, setTimeStart] = useState(0);
  const [timeEnd,   setTimeEnd]   = useState(23);
  const isFull = timeStart === 0 && timeEnd === 23;

  const stats = useMemo(() => {
    if (!dongs?.length) return null;
    const totalPop = dongs.reduce((s,d) => s+(d.total||0), 0);
    const sumHour  = Array(24).fill(0);
    const sumPurp  = {};
    const sumAge   = { "0_19":0, "20_39":0, "40_59":0, "60plus":0 };
    let   totalFor = 0, totalDomestic = 0, sumWeekday = 0, sumWeekend = 0;
    let   distW = 0, timeW = 0;
    const sumForeignCountry = {};

    dongs.forEach(d => {
      d.hour?.forEach((v,i) => { sumHour[i] += v; });
      Object.entries(d.purpose||{}).forEach(([k,v]) => { sumPurp[k]=(sumPurp[k]||0)+v; });
      Object.keys(sumAge).forEach(k => { sumAge[k] += d.age?.[k]||0; });
      totalFor += d.nationality?.foreign||0;
      totalDomestic += d.nationality?.domestic||0;
      Object.entries(d.foreign_country||{}).forEach(([k,v]) => { sumForeignCountry[k]=(sumForeignCountry[k]||0)+v; });
      sumWeekday += d.weekday||0;
      sumWeekend += d.weekend||0;
      distW += (d.avg_dist_m||0) * (d.total||0);
      timeW += (d.avg_time_min||0) * (d.total||0);
    });

    const sorted   = [...dongs].sort((a,b) => (b.total||0)-(a.total||0));
    const peakHour = sumHour.indexOf(Math.max(...sumHour));
    const topPurp  = Object.entries(sumPurp).sort((a,b)=>b[1]-a[1])[0]?.[0];
    const avgDist  = totalPop ? distW/totalPop : 0;
    const avgTime  = totalPop ? timeW/totalPop : 0;
    return { totalPop, sumHour, sumPurp, sumAge, totalFor, totalDomestic, sumForeignCountry, sumWeekday, sumWeekend, avgDist, avgTime, sorted, peakHour, topPurp };
  }, [dongs]);

  const rangeStats = useMemo(() => {
    if (!dongs?.length || isFull) return null;
    const sumAge  = { "0_19":0, "20_39":0, "40_59":0, "60plus":0 };
    const sumPurp = {};
    let totalPop = 0, peakVal = -1, peakHour = null;
    dongs.forEach(d => {
      for (let h = timeStart; h <= timeEnd; h++) {
        totalPop += d.hour?.[h] || 0;
        Object.keys(sumAge).forEach(k => { sumAge[k] += d.age_hour?.[k]?.[h] || 0; });
        if (d.purpose_hour) Object.entries(d.purpose_hour).forEach(([k,arr]) => { sumPurp[k] = (sumPurp[k]||0) + (arr?.[h]||0); });
      }
    });
    if (stats?.sumHour) {
      for (let h = timeStart; h <= timeEnd; h++) {
        if ((stats.sumHour[h]||0) > peakVal) { peakVal = stats.sumHour[h]; peakHour = h; }
      }
    }
    const topPurp = Object.entries(sumPurp).sort((a,b)=>b[1]-a[1])[0]?.[0];
    return { ...stats, totalPop, sumAge, sumPurp, peakHour, topPurp };
  }, [dongs, stats, timeStart, timeEnd, isFull]);

  if (!stats) return null;
  const d = rangeStats || stats;
  const rangeLabel = isFull ? "전체" : `${timeStart}~${timeEnd}시`;
  const totalInRange = isFull
    ? stats.sumHour.reduce((s,v) => s+v, 0)
    : stats.sumHour.slice(timeStart, timeEnd+1).reduce((s,v) => s+v, 0);

  return (
    <motion.div initial="hidden" animate="show">
      <motion.div custom={0} variants={ITEM}>
        <div style={{ fontSize:24, fontWeight:700, marginBottom:3 }}>강남구 전체 현황</div>
        <div style={{ fontSize:14, color:"var(--text-sub)", marginBottom:20 }}>행정동을 클릭하면 상세 리포트를 볼 수 있어요</div>
      </motion.div>

      <motion.div custom={1} variants={ITEM}>
        <Section title="핵심 지표">
          <div style={{ display:"flex", gap:8, marginBottom:8 }}>
            <KPI label="강남구 총 이동" value={`${(stats.totalPop/1e6).toFixed(1)}M`} sub="내부 이동 합계" />
            <KPI label="외국인 이동" value={`${(stats.totalFor/1e4).toFixed(0)}만`} sub="단기체류 기준" />
          </div>
          <div style={{ display:"flex", gap:8, marginBottom:8 }}>
            <KPI label="피크 시간" value={`${d.peakHour}시`} sub={isFull ? "강남구 전체 기준" : `${rangeLabel} 내 피크`} />
            <KPI label="주요 목적" value={d.topPurp||"—"} sub="가장 많은 이동 목적" />
          </div>
          <div style={{ display:"flex", gap:8 }}>
            <KPI label="평균 이동거리" value={`${(stats.avgDist/1000).toFixed(1)}km`} sub="강남구 전체 평균" />
            <KPI label="평균 이동시간" value={`${stats.avgTime.toFixed(0)}분`} sub="강남구 전체 평균" />
          </div>
        </Section>
      </motion.div>

      <motion.div custom={2} variants={ITEM}>
        <Section title="시간대별 이동 (전체)">
          <HourChart hour={stats.sumHour} rangeStart={timeStart} rangeEnd={timeEnd}
            onBarClick={(h) => { setTimeStart(h); setTimeEnd(h); }} />
        </Section>
        <div style={{ marginBottom:20, padding:"12px 16px", background:"rgba(255,255,255,0.04)", borderRadius:12, border:"1px solid var(--glass-border-soft)" }}>
          <div style={{ display:"flex", alignItems:"center", gap:14 }}>
            <span style={{ fontSize:13, fontWeight:700, color:"var(--accent)", whiteSpace:"nowrap", minWidth:"82px" }}>{timeStart}시 ~ {timeEnd}시</span>
            <DualRange min={0} max={23} start={timeStart} end={timeEnd}
              onChange={(s,e) => { setTimeStart(s); setTimeEnd(e); }} />
            {!isFull && (
              <button onClick={() => { setTimeStart(0); setTimeEnd(23); }} style={{
                fontSize:10, padding:"3px 9px", borderRadius:6, whiteSpace:"nowrap",
                border:"1px solid rgba(255,255,255,0.2)", background:"transparent",
                color:"var(--text-sub)", cursor:"pointer",
              }}>전체</button>
            )}
          </div>
          <div style={{ fontSize:11, color:"var(--text-sub)", marginTop:9 }}>
            {rangeLabel} 이동인구 <span style={{ color:"var(--accent)", fontWeight:600 }}>{totalInRange.toLocaleString()}</span>
            {!isFull ? ` (전체의 ${((totalInRange/stats.sumHour.reduce((s,v)=>s+v,0))*100).toFixed(0)}%)` : ""}
          </div>
        </div>
      </motion.div>

      <motion.div custom={3} variants={ITEM}>
        <Section title={`연령대 구성 · ${rangeLabel}`}><AgeChart age={d.sumAge} /></Section>
      </motion.div>

      <motion.div custom={4} variants={ITEM}>
        <Section title={`이동 목적 · ${rangeLabel}`}><PurposeChart purpose={d.sumPurp} /></Section>
      </motion.div>

      <motion.div custom={5} variants={ITEM}>
        <Section title="외국인 구성">
          <ForeignChart
            nationality={{ domestic: stats.totalDomestic, foreign: stats.totalFor }}
            foreignCountry={stats.sumForeignCountry}
          />
        </Section>
      </motion.div>

      <motion.div custom={7} variants={ITEM}>
        <Section title="유동인구 상위 행정동">
          {stats.sorted.slice(0,8).map((d,i) => {
            const maxT = stats.sorted[0].total||1;
            return (
              <div key={d.code} className="card" style={{ display:"flex", alignItems:"center", gap:12, marginBottom:7 }}>
                <div style={{ width:24, textAlign:"center", fontSize:14, color:i<3?"var(--accent)":"var(--text-sub)", fontWeight:700 }}>{i+1}</div>
                <div style={{ flex:1 }}>
                  <div style={{ fontSize:15, fontWeight:i<3?600:400 }}>{d.name}</div>
                  <div style={{ width:"100%", height:3, borderRadius:2, background:"rgba(255,255,255,0.07)", marginTop:5 }}>
                    <div style={{ width:`${(d.total/maxT)*100}%`, height:"100%", borderRadius:2, background:"var(--accent)", opacity:0.6 }} />
                  </div>
                </div>
                <div style={{ fontSize:13, color:"var(--text-sub)", flexShrink:0 }}>{(d.total/1e4).toFixed(0)}만</div>
              </div>
            );
          })}
        </Section>
      </motion.div>
    </motion.div>
  );
}

export default function DistrictReport({ dong, dongs, selectedHour }) {
  const [timeStart, setTimeStart] = useState(0);
  const [timeEnd, setTimeEnd] = useState(23);

  if (!dong) return <Overview dongs={dongs} />;

  const getHourRange = (hourArray) => {
    if (!hourArray) return 0;
    let sum = 0;
    for (let h = timeStart; h <= timeEnd; h++) sum += hourArray[h] || 0;
    return sum;
  };

  const sumRange = (byHour, fallback) => {
    if (!byHour) return fallback;
    const out = {};
    for (const [k, arr] of Object.entries(byHour)) {
      let s = 0;
      for (let h = timeStart; h <= timeEnd; h++) s += arr[h] || 0;
      out[k] = s;
    }
    return out;
  };

  const isFull = timeStart === 0 && timeEnd === 23;
  const ageR       = isFull ? dong.age       : sumRange(dong.age_hour,       dong.age);
  const purposeR   = isFull ? dong.purpose   : sumRange(dong.purpose_hour,   dong.purpose);
  const transportR = isFull ? dong.transport : sumRange(dong.transport_hour, dong.transport);
  const rangeLabel = isFull ? "전체 시간" : `${timeStart}~${timeEnd}시`;

  const totalInRange = getHourRange(dong.hour);
  const foreignRatio = dong.nationality
    ? ((dong.nationality.foreign/(dong.nationality.domestic+dong.nationality.foreign))*100).toFixed(1)
    : "—";
  let peakHour = null, peakVal = -1;
  if (dong.hour) for (let h = timeStart; h <= timeEnd; h++) {
    if ((dong.hour[h]||0) > peakVal) { peakVal = dong.hour[h]||0; peakHour = h; }
  }
  const weekendRatio = dong.total ? ((dong.weekend/dong.total)*100).toFixed(0) : "—";
  const topPurpose   = purposeR ? Object.entries(purposeR).sort((a,b)=>b[1]-a[1])[0]?.[0] : "—";

  return (
    <motion.div initial="hidden" animate="show" key={dong.code}>
      <motion.div custom={0} variants={ITEM}>
        <div style={{ fontSize:24, fontWeight:700, marginBottom:3 }}>{dong.name}</div>
        <div style={{ fontSize:14, color:"var(--text-sub)", marginBottom:20 }}>강남구 상권 리포트</div>
      </motion.div>

      <motion.div custom={1} variants={ITEM}>
        <Section title="핵심 지표">
          <div style={{ display:"flex", gap:8, marginBottom:8 }}>
            <KPI label="총 이동인구" value={`${(totalInRange/1e4).toFixed(0)}만`} sub={isFull ? "강남 내부 이동" : rangeLabel} />
            <KPI label="외국인 비율" value={`${foreignRatio}%`} sub="단기체류 기준" />
          </div>
          <div style={{ display:"flex", gap:8, marginBottom:8 }}>
            <KPI label="피크 시간" value={peakHour!=null?`${peakHour}시`:"—"} sub={isFull ? "가장 많은 이동" : `${rangeLabel} 내 피크`} />
            <KPI label="주말 비율" value={`${weekendRatio}%`} sub={`주요 목적: ${topPurpose}`} />
          </div>
          <div style={{ display:"flex", gap:8 }}>
            <KPI label="평균 이동거리" value={`${((dong.avg_dist_m||0)/1000).toFixed(1)}km`} sub="이동인구 가중 평균" />
            <KPI label="평균 이동시간" value={`${(dong.avg_time_min||0).toFixed(0)}분`} sub="이동인구 가중 평균" />
          </div>
        </Section>
      </motion.div>

      <motion.div custom={2} variants={ITEM}>
        <Section title="시간대별 이동">
          <HourChart hour={dong.hour} rangeStart={timeStart} rangeEnd={timeEnd}
            onBarClick={(h) => { setTimeStart(h); setTimeEnd(h); }} />
        </Section>
        <div style={{ marginBottom:20, padding:"12px 16px", background:"rgba(255,255,255,0.04)", borderRadius:12, border:"1px solid var(--glass-border-soft)" }}>
          <div style={{ display:"flex", alignItems:"center", gap:14 }}>
            <span style={{ fontSize:13, fontWeight:700, color:"var(--accent)", whiteSpace:"nowrap", minWidth:"82px" }}>{timeStart}시 ~ {timeEnd}시</span>
            <DualRange min={0} max={23} start={timeStart} end={timeEnd}
              onChange={(s, e) => { setTimeStart(s); setTimeEnd(e); }} />
            {!isFull && (
              <button onClick={() => { setTimeStart(0); setTimeEnd(23); }} style={{
                fontSize:10, padding:"3px 9px", borderRadius:6, whiteSpace:"nowrap",
                border:"1px solid rgba(255,255,255,0.2)", background:"transparent",
                color:"var(--text-sub)", cursor:"pointer",
              }}>전체</button>
            )}
          </div>
          <div style={{ fontSize:11, color:"var(--text-sub)", marginTop:9 }}>
            {rangeLabel} 이동인구 <span style={{ color:"var(--accent)", fontWeight:600 }}>{totalInRange.toLocaleString()}</span>
            {!isFull && dong.total ? ` (전체의 ${((totalInRange/dong.total)*100).toFixed(0)}%)` : ""}
          </div>
        </div>
      </motion.div>

      <motion.div custom={3} variants={ITEM}>
        <Section title={isFull ? "연령대 구성" : `연령대 구성 · ${rangeLabel}`}><AgeChart age={ageR} /></Section>
      </motion.div>

      <motion.div custom={4} variants={ITEM}>
        <Section title={isFull ? "이동 목적" : `이동 목적 · ${rangeLabel}`}><PurposeChart purpose={purposeR} /></Section>
      </motion.div>

      <motion.div custom={5} variants={ITEM}>
        <Section title={isFull ? "이동 수단" : `이동 수단 · ${rangeLabel}`}><TransportChart transport={transportR} /></Section>
      </motion.div>

      <motion.div custom={6} variants={ITEM}>
        <Section title="외국인 구성">
          <ForeignChart nationality={dong.nationality} foreignCountry={dong.foreign_country} />
        </Section>
      </motion.div>

      <motion.div custom={6} variants={ITEM}>
        <Section title="주요 목적지 TOP 5">
          {dong.top_dest?.slice(0,5).map((d,i) => (
            <div key={d.code} className="card" style={{ display:"flex", alignItems:"center", gap:12, marginBottom:7 }}>
              <div style={{ width:24, textAlign:"center", fontSize:14, color:"var(--accent)", fontWeight:700 }}>{i+1}</div>
              <div style={{ flex:1, fontSize:15 }}>{d.name}</div>
              <div style={{ fontSize:13, color:"var(--text-sub)" }}>{d.count.toLocaleString()}</div>
            </div>
          ))}
        </Section>
      </motion.div>
    </motion.div>
  );
}
