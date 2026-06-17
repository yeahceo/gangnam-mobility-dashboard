import { useEffect, useRef } from "react";
import L from "leaflet";

const TILE = "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}";
const GANGNAM_BOUNDS = [[37.464, 126.988], [37.570, 127.106]];

const MODE_COLORS = {
  location: "#38bdf8",
  report:   "#818cf8",
  simulator:"#34d399",
};

function hexToRgba(hex, a) {
  const r = parseInt(hex.slice(1,3),16);
  const g = parseInt(hex.slice(3,5),16);
  const b = parseInt(hex.slice(5,7),16);
  return `rgba(${r},${g},${b},${Math.max(0,Math.min(1,a))})`;
}

function buildBezier(src, dst) {
  const CURVE = 0.22;
  const midLat = (src[0]+dst[0])/2 + (dst[1]-src[1])*CURVE;
  const midLon = (src[1]+dst[1])/2 - (dst[0]-src[0])*CURVE;
  const pts = [];
  for (let t = 0; t <= 1; t += 0.02) {
    pts.push([
      (1-t)*(1-t)*src[0] + 2*(1-t)*t*midLat + t*t*dst[0],
      (1-t)*(1-t)*src[1] + 2*(1-t)*t*midLon + t*t*dst[1],
    ]);
  }
  return { pts, midLat, midLon };
}

function bezierAt(src, dst, t) {
  const CURVE = 0.22;
  const midLat = (src[0]+dst[0])/2 + (dst[1]-src[1])*CURVE;
  const midLon = (src[1]+dst[1])/2 - (dst[0]-src[0])*CURVE;
  return [
    (1-t)*(1-t)*src[0] + 2*(1-t)*t*midLat + t*t*dst[0],
    (1-t)*(1-t)*src[1] + 2*(1-t)*t*midLon + t*t*dst[1],
  ];
}

function makeLabelIcon(name) {
  const el = document.createElement("div");
  el.style.cssText = `
    color:rgba(255,255,255,0.82); font-size:11px;
    font-family:'Pretendard',-apple-system,sans-serif; font-weight:600;
    white-space:nowrap; pointer-events:none; user-select:none;
    text-shadow:0 1px 4px rgba(0,0,0,0.95),0 0 8px rgba(0,0,0,0.9);
    transform:translateX(-50%);
  `;
  el.textContent = name;
  return L.divIcon({ html:el, className:"", iconSize:[0,0], iconAnchor:[0,-22] });
}

const TOP3_COLORS = ["#38bdf8", "#818cf8", "#34d399"];

export default function MapView({ dongs, selectedDong, onSelectDong, mode, scores, selectedHour }) {
  const mapRef       = useRef(null);
  const canvasRef    = useRef(null);
  const leafletRef   = useRef(null);
  const markersRef   = useRef([]);
  const labelsRef    = useRef([]);
  const flowRef      = useRef([]);
  const animRef      = useRef(null);
  const dotsRef      = useRef([]);
  const dongGeoRef   = useRef(null);
  const dongLayerRef = useRef([]);

  useEffect(() => {
    if (leafletRef.current) return;
    const map = L.map(mapRef.current, { zoomControl:true, attributionControl:true })
      .setView([37.517, 127.047], 13);

    L.tileLayer(TILE, {
      maxZoom: 16,
      attribution:'<span style="color:rgba(255,255,255,0.2);font-size:9px">Powered by Esri &copy; HERE, Garmin, FAO, NOAA, USGS &copy; OSM</span>',
    }).addTo(map);

    leafletRef.current = map;

    // 동별 폴리곤 사전 로드
    fetch("/data/gangnam_dongs.geojson")
      .then(r => r.json())
      .then(data => { dongGeoRef.current = data; });

    // 강남구 경계 아웃라인
    fetch("/data/gangnam_outline.geojson")
      .then(r => r.json())
      .then(data => {
        L.geoJSON(data, {
          style: {
            color: "#ffffff",
            weight: 2.5,
            opacity: 0.85,
            fillOpacity: 0,
            dashArray: null,
          },
          interactive: false,
        }).addTo(map);
      });

    map.whenReady(() => {
      const panelWidth = window.innerWidth * 0.5 + 16;
      map.fitBounds(GANGNAM_BOUNDS, {
        paddingTopLeft:     [20, 20],
        paddingBottomRight: [panelWidth, 20],
        animate: false,
      });
    });

    return () => { map.remove(); leafletRef.current = null; };
  }, []);

  useEffect(() => {
    const map = leafletRef.current;
    const canvas = canvasRef.current;
    if (!map || !canvas) return;
    const sync = () => {
      canvas.width  = mapRef.current.clientWidth;
      canvas.height = mapRef.current.clientHeight;
    };
    sync();
    map.on("resize", sync);
    window.addEventListener("resize", sync);
    return () => { map.off("resize", sync); window.removeEventListener("resize", sync); };
  }, []);

  useEffect(() => {
    const map = leafletRef.current;
    if (!map || !dongs?.length) return;

    markersRef.current.forEach(m => m.remove());
    labelsRef.current.forEach(m => m.remove());
    dongLayerRef.current.forEach(l => l.remove());
    markersRef.current  = [];
    labelsRef.current   = [];
    dongLayerRef.current = [];

    const color = MODE_COLORS[mode] || "#818cf8";

    // ── 입지추천 + 점수 있을 때: top3 폴리곤만 표기 ──────────────
    if (mode === "location" && scores && dongGeoRef.current) {
      const top3codes = Object.entries(scores)
        .sort(([,a],[,b]) => b - a)
        .slice(0, 3)
        .map(([code]) => code);
      const top3 = top3codes.map(code => dongs.find(d => d.code === code)).filter(Boolean);

      top3.forEach((dong, rank) => {
        const c    = TOP3_COLORS[rank];
        const feat = dongGeoRef.current.features.find(f => f.properties.name === dong.name);

        if (feat) {
          // 글로우 레이어 5겹 — 부드러운 그라데이션
          [[22, 0.04, 0.03], [14, 0.08, 0.06], [8, 0.15, 0.1], [4, 0.35, 0.16], [1.5, 0.75, 0.2]].forEach(([w, o, fo]) => {
            const l = L.geoJSON(feat, {
              style: { color:c, weight:w, opacity:o, fillColor:c, fillOpacity:fo, smoothFactor:2 },
              interactive: false,
            }).addTo(map);
            dongLayerRef.current.push(l);
          });
        }

        // 라벨 — 폴리곤 중앙에 배치
        const labelEl = document.createElement("div");
        labelEl.style.cssText = `
          color:${c}; font-size:12px; font-weight:700;
          font-family:'Pretendard',-apple-system,sans-serif;
          white-space:nowrap; pointer-events:none; user-select:none;
          text-shadow:0 1px 5px rgba(0,0,0,1),0 0 10px rgba(0,0,0,0.95);
          transform:translate(-50%,-50%);
        `;
        labelEl.textContent = dong.name;
        const label = L.marker([dong.lat, dong.lon], {
          icon: L.divIcon({ html:labelEl, className:"", iconSize:[0,0], iconAnchor:[0,0] }),
          interactive: false,
          zIndexOffset: 1001 - rank,
        }).addTo(map);
        labelsRef.current.push(label);
      });
      return;
    }

    // ── 기본 버블 렌더링 (report / simulator / location 점수 없음) ──
    const getValue = (dong) => {
      if (selectedHour !== null && selectedHour !== undefined && dong.hour?.length) {
        return dong.hour[selectedHour] || 0;
      }
      return dong.total || 0;
    };
    const maxTotal  = Math.max(...dongs.map(getValue), 1);
    const isReport  = mode === "report";

    dongs.forEach(dong => {
      const ratio = scores?.[dong.code] ?? (getValue(dong) / maxTotal);
      const r     = 7 + ratio * 16;
      const alpha = 0.5 + ratio * 0.45;
      const g1 = r * (isReport ? 4 : 2.4);
      const g2 = r * (isReport ? 9 : 5);
      const shadow      = `0 0 ${g1}px ${color}ee, 0 0 ${g2}px ${color}66, inset 0 0 ${r*0.6}px rgba(255,255,255,0.45)`;
      const shadowHover = `0 0 ${g1*1.7}px ${color}ff, 0 0 ${g2*1.6}px ${color}99, inset 0 0 ${r*0.9}px rgba(255,255,255,0.65)`;

      const el = document.createElement("div");
      el.style.cssText = `
        width:${r*2}px;height:${r*2}px;border-radius:50%;
        background:radial-gradient(circle at 38% 34%, ${color}ff 0%, ${color}cc 45%, ${color}77 100%);
        opacity:${alpha};
        border:1.5px solid ${color};
        box-shadow:${shadow};
        cursor:pointer;transition:all 0.22s;
      `;
      const marker = L.marker([dong.lat, dong.lon], {
        icon: L.divIcon({ html:el, className:"", iconSize:[r*2,r*2], iconAnchor:[r,r] }),
        zIndexOffset: Math.floor(ratio*1000),
      }).addTo(map);
      marker.on("click",     () => onSelectDong?.(dong));
      marker.on("mouseover", () => { el.style.opacity="1"; el.style.transform="scale(1.28)"; el.style.boxShadow=shadowHover; });
      marker.on("mouseout",  () => { el.style.opacity=String(alpha); el.style.transform=""; el.style.boxShadow=shadow; });
      markersRef.current.push(marker);

      const label = L.marker([dong.lat, dong.lon], {
        icon: makeLabelIcon(dong.name), interactive:false,
        zIndexOffset: Math.floor(ratio*1000)+1,
      }).addTo(map);
      labelsRef.current.push(label);
    });
  }, [dongs, mode, scores, selectedHour]);

  useEffect(() => {
    const map    = leafletRef.current;
    const canvas = canvasRef.current;
    cancelAnimationFrame(animRef.current);
    animRef.current = null;
    flowRef.current.forEach(l => l.remove());
    flowRef.current = [];
    dotsRef.current = [];

    if (!map || !selectedDong) {
      canvas?.getContext("2d")?.clearRect(0, 0, canvas.width, canvas.height);
      if (map) {
        // 상권리포트 초기: 모든 동의 이동 흐름선을 얇게 표시
        if (mode === "report" && dongs?.length) {
          const color = MODE_COLORS["report"];
          const drawAllFlows = () => {
            try {
              if (!leafletRef.current || !map.getPane("overlayPane")) return;
              dongs.forEach(dong => {
                if (!dong.top_dest?.length) return;
                const maxC = Math.max(...dong.top_dest.map(d => d.count), 1);
                dong.top_dest.slice(0, 7).forEach(dest => {
                  if (!dest.lat || !dest.lon) return;
                  const ratio = dest.count / maxC;
                  const { pts } = buildBezier([dong.lat, dong.lon], [dest.lat, dest.lon]);
                  const line = L.polyline(pts, {
                    color, weight: 0.4 + ratio * 0.9,
                    opacity: 0.04 + ratio * 0.11,
                    smoothFactor: 1, interactive: false,
                  }).addTo(map);
                  flowRef.current.push(line);
                });
              });
            } catch (e) { /* 렌더러 미준비 */ }
          };
          setTimeout(drawAllFlows, 80);
        }
        const panelWidth = window.innerWidth * 0.5 + 16;
        map.fitBounds(GANGNAM_BOUNDS, {
          paddingTopLeft:     [20, 20],
          paddingBottomRight: [panelWidth, 20],
          animate: true,
        });
      }
      return;
    }

    const color    = MODE_COLORS[mode] || "#818cf8";
    const maxCount = Math.max(...(selectedDong.top_dest?.map(d=>d.count)||[1]));

    selectedDong.top_dest?.slice(0, 15).forEach(dest => {
      if (!dest.lat || !dest.lon) return;
      const ratio  = dest.count / maxCount;
      const weight = 3 + ratio * 14;

      const { pts } = buildBezier(
        [selectedDong.lat, selectedDong.lon],
        [dest.lat, dest.lon]
      );

      const glow = L.polyline(pts, { color, weight:weight+22, opacity:ratio*0.26, interactive:false }).addTo(map);
      const line = L.polyline(pts, { color, weight, opacity:0.42 + ratio*0.55, smoothFactor:1 }).addTo(map);
      flowRef.current.push(glow, line);

      const numDots = Math.max(1, Math.round(ratio * 6));
      for (let i = 0; i < numDots; i++) {
        dotsRef.current.push({
          t:     i / numDots,
          speed: 0.09 + ratio * 0.07,
          src:   [selectedDong.lat, selectedDong.lon],
          dst:   [dest.lat, dest.lon],
          maxA:  0.55 + ratio * 0.4,
          r:     3.5 + ratio * 3.5,
        });
      }
    });

    const panelWidth = window.innerWidth * 0.5 + 16;
    const pt = map.latLngToContainerPoint([selectedDong.lat, selectedDong.lon]);
    // location/simulator 모드에서는 offset을 절반으로 조정
    const offsetX = mode === "report" ? panelWidth / 4 : panelWidth / 8;
    const targetX = pt.x + offsetX;
    const targetLatLng = map.containerPointToLatLng([targetX, pt.y]);
    map.flyTo(targetLatLng, 14, { duration: 0.9 });

    let last = performance.now();
    const ctx = canvas.getContext("2d");
    const step = (now) => {
      const dt = Math.min(0.05, (now-last)/1000);
      last = now;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      dotsRef.current.forEach(dot => {
        dot.t = (dot.t + dot.speed * dt) % 1;
        const [lat, lon] = bezierAt(dot.src, dot.dst, dot.t);
        const p    = map.latLngToContainerPoint(L.latLng(lat, lon));
        const fade = Math.sin(dot.t * Math.PI);
        const a    = dot.maxA * fade;

        // 바깥 컬러 헤일로
        ctx.beginPath();
        ctx.arc(p.x, p.y, dot.r * 4, 0, Math.PI * 2);
        ctx.fillStyle = hexToRgba(color, a * 0.18);
        ctx.fill();

        // 중간 컬러 글로우
        ctx.beginPath();
        ctx.arc(p.x, p.y, dot.r * 2.2, 0, Math.PI * 2);
        ctx.fillStyle = hexToRgba(color, a * 0.38);
        ctx.fill();

        // 흰색 코어 + shadowBlur 빛
        ctx.save();
        ctx.shadowColor = "rgba(255,255,255,0.95)";
        ctx.shadowBlur  = dot.r * 6;
        ctx.beginPath();
        ctx.arc(p.x, p.y, dot.r * 0.65, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255,255,255,${Math.min(1, a * 1.2)})`;
        ctx.fill();
        ctx.restore();
      });
      animRef.current = requestAnimationFrame(step);
    };
    animRef.current = requestAnimationFrame(step);

    return () => {
      cancelAnimationFrame(animRef.current);
      animRef.current = null;
      canvas?.getContext("2d")?.clearRect(0, 0, canvas.width, canvas.height);
    };
  }, [selectedDong, mode, dongs]);

  return (
    <div style={{ position:"relative", width:"100%", height:"100%" }}>
      <div ref={mapRef} style={{ width:"100%", height:"100%", zIndex:0 }} />
      <canvas ref={canvasRef} style={{ position:"absolute", inset:0, pointerEvents:"none", zIndex:5 }} />
    </div>
  );
}
