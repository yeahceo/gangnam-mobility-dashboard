import { useState, useMemo } from "react";
import { motion } from "framer-motion";

const ITEM = {
  hidden: { opacity:0, y:8 },
  show:   (i) => ({ opacity:1, y:0, transition:{ delay:i*0.05, duration:0.4 } }),
};

const TOP3_COLORS = ["#38bdf8", "#818cf8", "#34d399"];

const BIZ_PRESETS = [
  { label:"카페/음식점",  ageKey:"20_39", purposeKey:"기타",  foreignBonus:true },
  { label:"리테일/쇼핑",  ageKey:"20_39", purposeKey:"쇼핑",  foreignBonus:true },
  { label:"오피스/업무",  ageKey:"40_59", purposeKey:"출근",  foreignBonus:false },
  { label:"의료/클리닉",  ageKey:"60plus",purposeKey:"병원",  foreignBonus:false },
];

const AGE_LABEL = { "20_39":"20~39세", "40_59":"40~59세", "60plus":"60세+" };

function score(dong, preset) {
  const age = dong.age||{};
  const total = Object.values(age).reduce((s,v)=>s+v,0)||1;
  const ageScore = (age[preset.ageKey]||0)/total;

  const purpose = dong.purpose||{};
  const pTotal = Object.values(purpose).reduce((s,v)=>s+v,0)||1;
  const purposeScore = (purpose[preset.purposeKey]||0)/pTotal;

  const nat = dong.nationality||{};
  const nTotal = (nat.domestic||0)+(nat.foreign||0)||1;
  const foreignScore = preset.foreignBonus ? (nat.foreign||0)/nTotal : 0;

  const popScore = Math.log1p(dong.total||0)/Math.log1p(5e6);
  return ageScore*0.3 + purposeScore*0.3 + foreignScore*0.15 + popScore*0.25;
}

function scoreDetail(dong, preset) {
  const age = dong.age||{};
  const total = Object.values(age).reduce((s,v)=>s+v,0)||1;
  const ageScore = (age[preset.ageKey]||0)/total;

  const purpose = dong.purpose||{};
  const pTotal = Object.values(purpose).reduce((s,v)=>s+v,0)||1;
  const purposeScore = (purpose[preset.purposeKey]||0)/pTotal;

  const nat = dong.nationality||{};
  const nTotal = (nat.domestic||0)+(nat.foreign||0)||1;
  const foreignScore = preset.foreignBonus ? (nat.foreign||0)/nTotal : 0;

  const popScore = Math.log1p(dong.total||0)/Math.log1p(5e6);
  return { ageScore, purposeScore, foreignScore, popScore };
}

export default function LocationFinder({ dongs, onScores, onSelectDong }) {
  const [preset, setPreset] = useState(0);

  const ranked = useMemo(() => {
    if (!dongs?.length) return [];
    return dongs.map(d => ({ ...d, score:score(d, BIZ_PRESETS[preset]) }))
      .sort((a,b) => b.score-a.score);
  }, [dongs, preset]);

  useMemo(() => {
    if (!ranked.length) return;
    const max = ranked[0].score;
    const map = {};
    ranked.forEach(d => { map[d.code] = d.score/max; });
    onScores?.(map);
  }, [ranked]);

  return (
    <div>
      <div style={{ fontSize:14, color:"var(--text-sub)", marginBottom:12 }}>업종 선택</div>
      <div style={{ display:"flex", gap:7, flexWrap:"wrap", marginBottom:22 }}>
        {BIZ_PRESETS.map((p,i) => (
          <button key={i} onClick={() => setPreset(i)} style={{
            padding:"8px 18px", borderRadius:20, border:"1px solid",
            borderColor: preset===i ? "var(--accent)" : "var(--glass-border)",
            background:  preset===i ? "rgba(56,189,248,0.15)" : "transparent",
            color:       preset===i ? "var(--accent)" : "var(--text-sub)",
            fontSize:13, cursor:"pointer", transition:"all 0.2s",
          }}>{p.label}</button>
        ))}
      </div>

      <div style={{ fontSize:14, color:"var(--text-sub)", marginBottom:10 }}>추천 입지 TOP 3</div>
      <motion.div initial="hidden" animate="show" key={preset}>
        {ranked.slice(0, 3).map((d,i) => {
          const c    = TOP3_COLORS[i];
          const p    = BIZ_PRESETS[preset];
          const det  = scoreDetail(d, p);
          const tags = [
            `${AGE_LABEL[p.ageKey]} ${(det.ageScore*100).toFixed(0)}%`,
            `${p.purposeKey} ${(det.purposeScore*100).toFixed(0)}%`,
            ...(p.foreignBonus ? [`외국인 ${(det.foreignScore*100).toFixed(0)}%`] : []),
            `유동인구 ${(det.popScore*100).toFixed(0)}%`,
          ];
          return (
          <motion.div key={d.code} custom={i} variants={ITEM} className="card"
            onClick={() => onSelectDong?.(d)}
            style={{ marginBottom:7, cursor:"pointer" }}>
            <div style={{ display:"flex", alignItems:"center", gap:12, marginBottom:7 }}>
              <div style={{
                width:28, height:28, borderRadius:"50%", flexShrink:0,
                display:"flex", alignItems:"center", justifyContent:"center",
                background: `${c}28`, border: `1px solid ${c}`,
                fontSize:13, fontWeight:700, color: c,
              }}>{i+1}</div>
              <div style={{ flex:1 }}>
                <div style={{ fontSize:16, fontWeight:600 }}>{d.name}</div>
                <div style={{ fontSize:12, color:"var(--text-sub)", marginTop:1 }}>
                  이동인구 {d.total?(d.total/1e4).toFixed(0)+"만":"—"}
                </div>
              </div>
              <div style={{ textAlign:"right" }}>
                <div style={{ fontSize:15, fontWeight:600, color: c }}>{(d.score*100).toFixed(0)}점</div>
                <div style={{ width:52, height:3, borderRadius:2, background:"var(--glass-border)", marginTop:5 }}>
                  <div style={{ width:`${(d.score/ranked[0].score)*100}%`, height:"100%", borderRadius:2, background: c }} />
                </div>
              </div>
            </div>
            <div style={{ display:"flex", flexWrap:"wrap", gap:5 }}>
              {tags.map((tag,ti) => (
                <span key={ti} style={{
                  fontSize:10, padding:"2px 8px", borderRadius:10,
                  background:`${c}18`, border:`1px solid ${c}44`,
                  color:`${c}cc`,
                }}>{tag}</span>
              ))}
            </div>
          </motion.div>
          );
        })}
      </motion.div>
    </div>
  );
}
