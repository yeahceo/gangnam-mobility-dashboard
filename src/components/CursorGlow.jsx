import { useEffect } from "react";
import { motion, useMotionValue, useSpring } from "framer-motion";

export default function CursorGlow() {
  const x = useMotionValue(-200);
  const y = useMotionValue(-200);
  const sx = useSpring(x, { stiffness: 38, damping: 20 });
  const sy = useSpring(y, { stiffness: 38, damping: 20 });

  useEffect(() => {
    const move = (e) => { x.set(e.clientX); y.set(e.clientY); };
    window.addEventListener("mousemove", move);
    return () => window.removeEventListener("mousemove", move);
  }, []);

  return (
    <motion.div
      style={{
        position: "fixed",
        left: sx, top: sy,
        width: 72, height: 72,
        borderRadius: "50%",
        background: "radial-gradient(circle, rgba(255,255,255,0.80) 0%, rgba(255,255,255,0.32) 35%, rgba(255,255,255,0.06) 65%, transparent 100%)",
        translateX: "-50%", translateY: "-50%",
        pointerEvents: "none",
        zIndex: 9999,
        mixBlendMode: "screen",
      }}
    />
  );
}
