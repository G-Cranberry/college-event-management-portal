import { useEffect, useRef } from "react";
import castleBg from "../assets/castle-bg.jpg";
import { usePortal } from "../context/PortalContext";

/**
 * Continuous atmospheric background layered beneath all pages.
 * Combines subtle editorial celestial geometry, warm parchment/nocturne radial washes,
 * and gentle ambient floating gold dust motes via canvas (respecting reduced-motion).
 */
export function AmbientBackground() {
  const { theme } = usePortal();
  const canvasRef = useRef(null);
  const sparkCanvasRef = useRef(null);
  const glowRef = useRef(null);
  const themeRef = useRef(theme);
  themeRef.current = theme;

  useEffect(() => {
    const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const coarse = window.matchMedia && window.matchMedia("(pointer: coarse)").matches;
    const canvas = canvasRef.current;
    const sparkCanvas = sparkCanvasRef.current;
    if (!canvas || reduce) return;

    const ctx = canvas.getContext("2d");
    const sCtx = sparkCanvas ? sparkCanvas.getContext("2d") : null;
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let rafId = 0;
    let running = !document.hidden;
    let particles = [];
    const sparks = [];
    let lastX = -999;
    let lastY = -999;

    const spawn = () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: Math.random() * 1.6 + 0.5,
      vx: (Math.random() - 0.5) * 0.14,
      vy: -(Math.random() * 0.18 + 0.04),
      t: Math.random() * Math.PI * 2,
      tw: 0.008 + Math.random() * 0.018
    });

    const spawnSparks = (x, y, count = 2, burst = false) => {
      if (!sCtx || coarse) return;
      for (let i = 0; i < count; i++) {
        const angle = burst ? (Math.PI * 2 * i) / count + Math.random() * 0.5 : Math.random() * Math.PI * 2;
        const speed = burst ? 0.8 + Math.random() * 1.4 : 0.25 + Math.random() * 0.75;
        sparks.push({
          x: x + (Math.random() - 0.5) * 3,
          y: y + (Math.random() - 0.5) * 3,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed + (burst ? 0.1 : 0.22),
          size: (burst ? 2.2 : 1.4) + Math.random() * 1.8,
          life: 1,
          decay: (burst ? 0.024 : 0.03) + Math.random() * 0.02,
          star: Math.random() > 0.38
        });
      }
      if (sparks.length > 90) {
        sparks.splice(0, sparks.length - 90);
      }
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (sparkCanvas && sCtx) {
        sparkCanvas.width = width * dpr;
        sparkCanvas.height = height * dpr;
        sparkCanvas.style.width = `${width}px`;
        sparkCanvas.style.height = `${height}px`;
        sCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      const count = Math.round(Math.min(34, width / 42));
      particles = Array.from({ length: count }, spawn);
    };

    const draw = () => {
      if (!running) return;
      ctx.clearRect(0, 0, width, height);
      const dark = themeRef.current === "dark";

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.t += p.tw;
        p.x += p.vx + Math.sin(p.t) * 0.06;
        p.y += p.vy;
        if (p.y < -12 || p.x < -12 || p.x > width + 12) {
          particles[i] = { ...spawn(), y: height + 8 };
          continue;
        }
        const alpha = (0.16 + Math.sin(p.t * 3) * 0.12) * (dark ? 0.85 : 0.6);
        const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 5.2);
        grad.addColorStop(0, dark ? `rgba(244, 210, 126, ${alpha})` : `rgba(168, 120, 38, ${alpha * 0.65})`);
        grad.addColorStop(1, "rgba(244, 210, 126, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 5.2, 0, Math.PI * 2);
        ctx.fill();
      }

      if (sCtx) {
        sCtx.clearRect(0, 0, width, height);
        for (let i = sparks.length - 1; i >= 0; i--) {
          const s = sparks[i];
          s.x += s.vx;
          s.y += s.vy;
          s.vy += 0.02;
          s.life -= s.decay;
          if (s.life <= 0) {
            sparks.splice(i, 1);
            continue;
          }
          const a = s.life * (dark ? 0.92 : 0.85);
          const r = s.size * (0.45 + s.life * 0.65);
          sCtx.save();
          sCtx.translate(s.x, s.y);
          if (s.star) {
            sCtx.fillStyle = dark ? `rgba(255, 232, 152, ${a})` : `rgba(196, 134, 28, ${a})`;
            sCtx.beginPath();
            sCtx.moveTo(0, -r * 1.45);
            sCtx.lineTo(r * 0.36, -r * 0.36);
            sCtx.lineTo(r * 1.45, 0);
            sCtx.lineTo(r * 0.36, r * 0.36);
            sCtx.lineTo(0, r * 1.45);
            sCtx.lineTo(-r * 0.36, r * 0.36);
            sCtx.lineTo(-r * 1.45, 0);
            sCtx.lineTo(-r * 0.36, -r * 0.36);
            sCtx.closePath();
            sCtx.fill();
          } else {
            sCtx.fillStyle = dark ? `rgba(248, 206, 98, ${a})` : `rgba(182, 118, 22, ${a})`;
            sCtx.beginPath();
            sCtx.arc(0, 0, r * 0.68, 0, Math.PI * 2);
            sCtx.fill();
          }
          sCtx.restore();
        }
      }

      rafId = requestAnimationFrame(draw);
    };

    resize();
    rafId = requestAnimationFrame(draw);

    const onVisibility = () => {
      running = !document.hidden;
      if (running) rafId = requestAnimationFrame(draw);
    };

    const onPointerMove = (e) => {
      if (coarse) return;
      if (glowRef.current) {
        glowRef.current.style.left = `${e.clientX}px`;
        glowRef.current.style.top = `${e.clientY}px`;
        glowRef.current.style.opacity = "1";
      }
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      if (dx * dx + dy * dy >= 16) {
        lastX = e.clientX;
        lastY = e.clientY;
        spawnSparks(e.clientX, e.clientY, 2, false);
      }
    };
    const onPointerDown = (e) => {
      if (coarse) return;
      spawnSparks(e.clientX, e.clientY, 6, true);
    };
    const onPointerLeave = () => {
      if (glowRef.current) glowRef.current.style.opacity = "0";
      lastX = -999;
      lastY = -999;
    };

    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", onVisibility);
    if (!coarse) {
      window.addEventListener("mousemove", onPointerMove, { passive: true });
      window.addEventListener("mousedown", onPointerDown, { passive: true });
      document.addEventListener("mouseleave", onPointerLeave);
    }

    return () => {
      running = false;
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("mousemove", onPointerMove);
      window.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("mouseleave", onPointerLeave);
    };
  }, []);

  return (
    <>
      <div className="atmo-canvas-wrap" aria-hidden="true">
        <div className="atmo-castle" style={{ backgroundImage: `url("${castleBg}")` }} />
        <div className="atmo-wash atmo-wash-a" />
        <div className="atmo-wash atmo-wash-b" />
        <div className="atmo-wash atmo-wash-c" />
        <div className="atmo-grain" />
        <svg className="atmo-filigree" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice">
          <defs>
            <radialGradient id="atmoRingGrad" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="currentColor" stopOpacity="0.16" />
              <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
            </radialGradient>
          </defs>
          <circle cx="1180" cy="210" r="340" fill="none" stroke="currentColor" stopOpacity="0.09" strokeWidth="1" />
          <circle cx="1180" cy="210" r="260" fill="none" stroke="currentColor" stopOpacity="0.06" strokeWidth="1" strokeDasharray="3 9" />
          <circle cx="220" cy="700" r="300" fill="none" stroke="currentColor" stopOpacity="0.07" strokeWidth="1" />
          <path d="M0 140 Q 720 60 1440 160" fill="none" stroke="currentColor" stopOpacity="0.06" strokeWidth="1" />
        </svg>
      </div>
      <canvas ref={canvasRef} id="magicCanvas" aria-hidden="true" />
      <canvas ref={sparkCanvasRef} id="wandSparkCanvas" aria-hidden="true" />
      <div ref={glowRef} id="cursorGlow" className="cursor-glow" aria-hidden="true" />
    </>
  );
}
