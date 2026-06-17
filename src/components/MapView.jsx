import { useEffect, useRef } from "react";
import L from "leaflet";

const OSM = "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png";
const GANGNAM_CENTER = [37.517, 127.047];

const MODE_COLORS = {
  location: "#38bdf8",
  report:   "#818cf8",
  simulator:"#34d399",
};

function hexToRgba(hex, a) {
  const r = parseInt(hex.slice(1,3),16);
  const g = parseInt(hex.slice(3,5),16);
  const b = parseInt(hex.slice(5,7),16);
  return `rgba(${r},${g},${b},${a})`;
}

function bezierAt(src, dst, t) {
  const midLat = (src[0]+dst[0])/2 + (dst[1]-src[1])*0.12;
  const midLon = (src[1]+dst[1])/2 - (dst[0]-src[0])*0.12;
  return [
    (1-t)*(1-t)*src[0] + 2*(1-t)*t*midLat + t*t*dst[0],
    (1-t)*(1-t)*src[1] + 2*(1-t)*t*midLon + t*t*dst[1],
  ];
}

function makeLabelIcon(name) {
  const el = document.createElement("div");
  el.style.cssText = `
    color:rgba(255,255,255,0.85); font-size:10px;
    font-family:'Pretendard',-apple-system,sans-serif; font-weight:600;
    white-space:nowrap; pointer-events:none; user-select:none;
    text-shadow:0 1px 4px rgba(0,0,0,0.95),0 0 8px rgba(0,0,0,0.8);
    transform:translateX(-50%);
  `;
  el.textContent = name;
  return L.divIcon({ html: el, className:"", iconSize:[0,0], iconAnchor:[0,-20] });
}

export default function MapView({ dongs, selectedDong, onSelectDong, mode, scores }) {
  const mapRef     = useRef(null);
  const canvasRef  = useRef(null);
  const leafletRef = useRef(null);
  const markersRef = useRef([]);
  const labelsRef  = useRef([]);
  const flowRef    = useRef([]);
  const animRef    = useRef(null);
  const dotsRef    = useRef([]);

  // Init map
  useEffect(() => {
    if (leafletRef.current) return;
    const map = L.map(mapRef.current, { zoomControl:true, attributionControl:true })
      .setView(GANGNAM_CENTER, 13);
    L.tileLayer(OSM, {
      maxZoom:19,
      attribution:'&copy; <a href="https://www.openstreetmap.org/copyright" style="color:rgba(255,255,255,0.3);font-size:9px">OpenStreetMap</a>',
    }).addTo(map);
    leafletRef.current = map;
    return () => { map.remove(); leafletRef.current = null; };
  }, []);

  // Sync canvas size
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

  // Bubble markers + labels
  useEffect(() => {
    const map = leafletRef.current;
    if (!map || !dongs?.length) return;
    markersRef.current.forEach(m => m.remove());
    labelsRef.current.forEach(m => m.remove());
    markersRef.current = [];
    labelsRef.current  = [];

    const color    = MODE_COLORS[mode] || "#818cf8";
    const maxTotal = Math.max(...dongs.map(d => d.total || 1));

    dongs.forEach(dong => {
      const ratio = scores?.[dong.code] ?? (dong.total / maxTotal);
      const r     = 7 + ratio * 16;
      const alpha = 0.28 + ratio * 0.55;

      const el = document.createElement("div");
      el.style.cssText = `
        width:${r*2}px;height:${r*2}px;border-radius:50%;
        background:${color};opacity:${alpha};
        border:1.5px solid ${color};
        box-shadow:0 0 ${r*1.6}px ${color}99;
        cursor:pointer;transition:all 0.22s;
      `;
      const marker = L.marker([dong.lat, dong.lon], {
        icon: L.divIcon({ html:el, className:"", iconSize:[r*2,r*2], iconAnchor:[r,r] }),
        zIndexOffset: Math.floor(ratio*1000),
      }).addTo(map);
      marker.on("click",     () => onSelectDong?.(dong));
      marker.on("mouseover", () => { el.style.opacity="1"; el.style.transform="scale(1.25)"; });
      marker.on("mouseout",  () => { el.style.opacity=String(alpha); el.style.transform=""; });
      markersRef.current.push(marker);

      const label = L.marker([dong.lat, dong.lon], {
        icon: makeLabelIcon(dong.name), interactive:false,
        zIndexOffset: Math.floor(ratio*1000)+1,
      }).addTo(map);
      labelsRef.current.push(label);
    });
  }, [dongs, mode, scores]);

  // Flow lines + animated dots when dong selected
  useEffect(() => {
    const map    = leafletRef.current;
    const canvas = canvasRef.current;
    if (animRef.current) { cancelAnimationFrame(animRef.current); animRef.current=null; }
    flowRef.current.forEach(l => l.remove());
    flowRef.current = [];
    dotsRef.current = [];

    if (!map || !selectedDong) {
      if (canvas) { canvas.getContext("2d").clearRect(0,0,canvas.width,canvas.height); }
      map?.flyTo(GANGNAM_CENTER, 13, { duration:0.6 });
      return;
    }

    const color    = MODE_COLORS[mode] || "#818cf8";
    const maxCount = Math.max(...(selectedDong.top_dest?.map(d=>d.count)||[1]));

    selectedDong.top_dest?.slice(0,15).forEach(dest => {
      if (!dest.lat || !dest.lon) return;
      const ratio  = dest.count / maxCount;
      const weight = Math.max(1.5, ratio*5);

      const midLat = (selectedDong.lat+dest.lat)/2 + (dest.lon-selectedDong.lon)*0.12;
      const midLon = (selectedDong.lon+dest.lon)/2 - (dest.lat-selectedDong.lat)*0.12;
      const pts    = [];
      for (let t=0; t<=1; t+=0.05) {
        pts.push([
          (1-t)*(1-t)*selectedDong.lat + 2*(1-t)*t*midLat + t*t*dest.lat,
          (1-t)*(1-t)*selectedDong.lon + 2*(1-t)*t*midLon + t*t*dest.lon,
        ]);
      }
      const glow = L.polyline(pts, { color, weight:weight+8, opacity:ratio*0.15, interactive:false }).addTo(map);
      const line = L.polyline(pts, { color, weight, opacity:0.25+ratio*0.45 }).addTo(map);
      flowRef.current.push(glow, line);

      // dots: 1-3 per connection depending on volume
      const numDots = Math.max(1, Math.round(ratio*3));
      for (let i=0; i<numDots; i++) {
        dotsRef.current.push({
          t:     i / numDots,
          speed: 0.10 + ratio*0.08,
          src:   [selectedDong.lat, selectedDong.lon],
          dst:   [dest.lat, dest.lon],
          maxA:  0.18 + ratio*0.22,
        });
      }
    });

    map.flyTo([selectedDong.lat, selectedDong.lon], 14, { duration:0.8 });

    // Animation loop
    let last = performance.now();
    const ctx = canvas.getContext("2d");
    const step = (now) => {
      const dt = Math.min(0.05, (now-last)/1000);
      last = now;
      ctx.clearRect(0,0,canvas.width,canvas.height);
      dotsRef.current.forEach(dot => {
        dot.t = (dot.t + dot.speed*dt) % 1;
        const [lat, lon] = bezierAt(dot.src, dot.dst, dot.t);
        const pt  = map.latLngToContainerPoint(L.latLng(lat, lon));
        const fade = Math.sin(dot.t*Math.PI);
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 2.5, 0, Math.PI*2);
        ctx.fillStyle = hexToRgba(MODE_COLORS[mode]||"#818cf8", dot.maxA*fade);
        ctx.fill();
      });
      animRef.current = requestAnimationFrame(step);
    };
    animRef.current = requestAnimationFrame(step);

    return () => {
      cancelAnimationFrame(animRef.current);
      animRef.current = null;
      if (canvas) canvas.getContext("2d").clearRect(0,0,canvas.width,canvas.height);
    };
  }, [selectedDong, mode]);

  return (
    <div style={{ position:"relative", width:"100%", height:"100%" }}>
      <div ref={mapRef} style={{ width:"100%", height:"100%", zIndex:0 }} />
      <canvas
        ref={canvasRef}
        style={{ position:"absolute", inset:0, pointerEvents:"none", zIndex:5 }}
      />
    </div>
  );
}
