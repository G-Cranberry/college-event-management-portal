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
    const trail = [];
    let lastTrailTime = 0;

    const spawn = () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: Math.random() * 1.6 + 0.5,
      vx: (Math.random() - 0.5) * 0.14,
      vy: -(Math.random() * 0.18 + 0.04),
      t: Math.random() * Math.PI * 2,
      tw: 0.008 + Math.random() * 0.018
    });

    const TRAIL_COLORS = ["#f6e6b4", "#f0c24b", "#fff3d2", "#f4cf80", "#d4d6f5"];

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
        for (let j = trail.length - 1; j >= 0; j--) {
          const s = trail[j];
          s.life -= 0.03;
          if (s.life <= 0) {
            trail.splice(j, 1);
            continue;
          }
          s.x += s.vx;
          s.y += s.vy;
          s.vy += 0.03;
          sCtx.save();
          sCtx.globalAlpha = s.life;
          sCtx.translate(s.x, s.y);
          sCtx.rotate(s.life * 4);
          sCtx.fillStyle = s.c;
          sCtx.beginPath();
          const r = s.r * s.life;
          sCtx.moveTo(0, -r * 2);
          sCtx.lineTo(r * 0.5, -r * 0.5);
          sCtx.lineTo(r * 2, 0);
          sCtx.lineTo(r * 0.5, r * 0.5);
          sCtx.lineTo(0, r * 2);
          sCtx.lineTo(-r * 0.5, r * 0.5);
          sCtx.lineTo(-r * 2, 0);
          sCtx.lineTo(-r * 0.5, -r * 0.5);
          sCtx.closePath();
          sCtx.fill();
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
      const now = performance.now();
      if (now - lastTrailTime < 28) return;
      lastTrailTime = now;
      for (let k = 0; k < 2; k++) {
        trail.push({
          x: e.clientX + (Math.random() - 0.5) * 6,
          y: e.clientY + (Math.random() - 0.5) * 6,
          vx: (Math.random() - 0.5) * 0.8,
          vy: Math.random() * 0.6 - 0.2,
          r: 2.6 + Math.random() * 3,
          life: 1,
          c: TRAIL_COLORS[(Math.random() * TRAIL_COLORS.length) | 0]
        });
      }
      if (trail.length > 80) {
        trail.splice(0, trail.length - 80);
      }
    };
    const onPointerDown = (e) => {
      if (coarse) return;
      for (let k = 0; k < 16; k++) {
        const an = Math.random() * Math.PI * 2;
        const sp = 1 + Math.random() * 2.6;
        trail.push({
          x: e.clientX,
          y: e.clientY,
          vx: Math.cos(an) * sp,
          vy: Math.sin(an) * sp,
          r: 2.5 + Math.random() * 3,
          life: 1,
          c: k % 3 ? "#f4d27e" : "#fff3d2"
        });
      }
    };
    const onPointerLeave = () => {
      if (glowRef.current) glowRef.current.style.opacity = "0";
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
      </div>
      <canvas ref={canvasRef} id="magicCanvas" aria-hidden="true" />
      <canvas ref={sparkCanvasRef} id="wandSparkCanvas" aria-hidden="true" />
      <div ref={glowRef} id="cursorGlow" className="cursor-glow" aria-hidden="true" />
    </>
  );
}
