import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import GradientHalo from "./components/GradientHalo";
import MapView from "./components/MapView";
import DistrictReport from "./components/DistrictReport";
import LocationFinder from "./components/LocationFinder";
import Simulator from "./components/Simulator";

const MODES = [
  { key: "report", label: "상권 리포트" },
  { key: "location", label: "입지 추천" },
  { key: "simulator", label: "시뮬레이터" },
];

const EASE = [0.16, 1, 0.3, 1];

export default function App() {
  const [ready, setReady] = useState(false);
  const [dongs, setDongs] = useState([]);
  const [mode, setMode] = useState("report");
  const [selectedDong, setSelectedDong] = useState(null);
  const [scores, setScores] = useState(null);

  useEffect(() => {
    fetch("/data/gangnam_summary.json")
      .then(r => r.json())
      .then(d => setDongs(d.dongs));
  }, []);

  const handleSelectDong = useCallback((dong) => {
    setSelectedDong(prev => prev?.code === dong.code ? null : dong);
  }, []);

  const handleModeChange = (m) => {
    setMode(m);
    setSelectedDong(null);
    setScores(null);
  };

  return (
    <>
      <GradientHalo onDone={() => setReady(true)} />

      <AnimatePresence>
        {ready && (
          <motion.div
            initial={{ opacity: 0, filter: "blur(8px)" }}
            animate={{ opacity: 1, filter: "blur(0px)" }}
            transition={{ duration: 0.8, ease: EASE }}
            style={{ position: "relative", height: "100dvh", width: "100vw", overflow: "hidden" }}
          >
            {/* MAP — fullscreen background */}
            <div style={{ position: "absolute", inset: 0, zIndex: 0 }}>
              <MapView
                dongs={dongs}
                selectedDong={selectedDong}
                onSelectDong={handleSelectDong}
                mode={mode}
                scores={scores}
              />
            </div>

            {/* HEADER — top left */}
            <div style={{
              position: "absolute", top: 20, left: 20, zIndex: 20,
              padding: "10px 18px", borderRadius: 14,
              background: "rgba(13,17,23,0.72)",
              backdropFilter: "blur(14px)",
              border: "1px solid rgba(255,255,255,0.1)",
            }}>
              <div style={{ fontSize: 10, color: "rgba(255,255,255,0.38)", letterSpacing: "0.18em", marginBottom: 3 }}>
                GANGNAM MOBILITY
              </div>
              <div style={{ fontSize: 16, fontWeight: 700, letterSpacing: "-0.01em" }}>
                강남구 생활이동 분석
              </div>
            </div>

            {/* HINT — bottom left */}
            <div style={{
              position: "absolute", bottom: 24, left: 20, zIndex: 20,
              padding: "7px 13px", borderRadius: 10,
              background: "rgba(13,17,23,0.6)",
              backdropFilter: "blur(10px)",
              border: "1px solid rgba(255,255,255,0.07)",
              fontSize: 10, color: "rgba(255,255,255,0.45)",
            }}>
              {mode === "report"    && "행정동 클릭 → 상권 리포트"}
              {mode === "location"  && "밝을수록 조건 적합도 높음"}
              {mode === "simulator" && "행정동 클릭 → 개발 영향 예측"}
            </div>

            {/* PANEL — floating right */}
            <div
              className="glass"
              style={{
                position: "absolute", top: 16, right: 16, bottom: 16,
                width: "50vw", zIndex: 20,
                display: "flex", flexDirection: "column",
                overflow: "hidden",
              }}
            >
              {/* mode tabs */}
              <div style={{
                flexShrink: 0,
                background: "rgba(13,17,23,0.5)",
                backdropFilter: "blur(8px)",
                borderBottom: "1px solid var(--glass-border-soft)",
                padding: "12px 14px 0",
              }}>
                <div style={{
                  display: "flex", gap: 2,
                  borderRadius: 10, background: "rgba(255,255,255,0.04)", padding: 3,
                }}>
                  {MODES.map(m => (
                    <button
                      key={m.key}
                      onClick={() => handleModeChange(m.key)}
                      style={{
                        flex: 1, padding: "8px 4px", borderRadius: 8,
                        border: "none", cursor: "pointer",
                        background: mode === m.key ? "rgba(255,255,255,0.11)" : "transparent",
                        color: mode === m.key ? "var(--text)" : "var(--text-sub)",
                        fontSize: 11, fontWeight: mode === m.key ? 600 : 400,
                        transition: "all 0.2s", fontFamily: "inherit",
                      }}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
                <div style={{ height: 12 }} />
              </div>

              {/* scrollable content */}
              <div style={{
                flex: 1, overflowY: "auto",
                padding: "16px 16px 24px",
                position: "relative", zIndex: 1,
              }}>
                <AnimatePresence mode="wait">
                  <motion.div
                    key={mode}
                    initial={{ opacity: 0, y: 10, filter: "blur(4px)" }}
                    animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.35, ease: EASE }}
                  >
                    {mode === "report" && <DistrictReport dong={selectedDong} dongs={dongs} />}
                    {mode === "location" && (
                      <LocationFinder dongs={dongs} onScores={setScores} onSelectDong={handleSelectDong} />
                    )}
                    {mode === "simulator" && (
                      <Simulator dongs={dongs} selectedDong={selectedDong} onSelectDong={handleSelectDong} />
                    )}
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
