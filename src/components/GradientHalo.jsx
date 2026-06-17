import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { EffectComposer, RenderPass, UnrealBloomPass, ShaderPass } from "three/examples/jsm/Addons.js";
import { RGBShiftShader } from "three/examples/jsm/shaders/RGBShiftShader.js";
import { motion, AnimatePresence } from "framer-motion";

function canUseWebGL() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl") || c.getContext("experimental-webgl"));
  } catch { return false; }
}

export default function GradientHalo({ onDone }) {
  const mountRef = useRef(null);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setVisible(false), 3200);
    const doneTimer = setTimeout(() => onDone?.(), 3200 + 900 + 100);
    return () => { clearTimeout(timer); clearTimeout(doneTimer); };
  }, [onDone]);

  useEffect(() => {
    if (!canUseWebGL()) { onDone?.(); return; }
    const container = mountRef.current;
    if (!container) return;

    const W = container.clientWidth, H = container.clientHeight;

    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog("#000000", 0.1, 1.1);
    scene.background = new THREE.Color("#0d1117");

    const camera = new THREE.PerspectiveCamera(25, W / H, 0.2, 1000);
    camera.position.z = 1.5;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    } catch { onDone?.(); return; }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(W, H);
    container.appendChild(renderer.domElement);

    const material = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.7, roughness: 0.2 });
    const cube = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), material);
    scene.add(cube);

    const dirLight = new THREE.DirectionalLight(0xffffff, 1);
    dirLight.position.set(2, 2, 2);
    scene.add(dirLight);
    scene.add(new THREE.AmbientLight(0xffffff, 0.5));

    const composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    const bloom = new UnrealBloomPass(new THREE.Vector2(W, H), 1, 0.1, 0.1);
    bloom.resolution = new THREE.Vector2(256, 256);
    composer.addPass(bloom);
    const rgbShift = new ShaderPass(RGBShiftShader);
    rgbShift.uniforms["amount"].value = 0.0025;
    composer.addPass(rgbShift);

    let frameId;
    const animate = () => {
      frameId = requestAnimationFrame(animate);
      cube.rotation.x += 0.001;
      cube.rotation.y += 0.001;
      composer.render();
    };
    animate();

    const onResize = () => {
      const w = container.clientWidth, h = container.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      composer.setSize(w, h);
    };
    window.addEventListener("resize", onResize);

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener("resize", onResize);
      composer.dispose();
      renderer.dispose();
      scene.clear();
      if (renderer.domElement && container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <AnimatePresence onExitComplete={onDone}>
      {visible && (
        <motion.div
          key="halo"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.04, filter: "blur(12px)" }}
          transition={{ duration: 0.9, ease: [0.25, 0.46, 0.45, 0.94] }}
          style={{
            position: "fixed", inset: 0, zIndex: 100,
            display: "flex", flexDirection: "column",
            alignItems: "center", justifyContent: "center",
          }}
        >
          <div ref={mountRef} style={{ position: "absolute", inset: 0 }} />
          <motion.div
            initial={{ opacity: 0, y: 16, filter: "blur(8px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            transition={{ delay: 0.4, duration: 1, ease: [0.25, 0.46, 0.45, 0.94] }}
            style={{ position: "relative", zIndex: 1, textAlign: "center", pointerEvents: "none" }}
          >
            <div style={{ fontSize: 13, letterSpacing: "0.2em", color: "rgba(255,255,255,0.4)", marginBottom: 12, textTransform: "uppercase" }}>
              Gangnam Mobility
            </div>
            <div style={{ fontSize: 28, fontWeight: 700, color: "#fff", letterSpacing: "-0.02em" }}>
              강남구 생활이동 분석
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
