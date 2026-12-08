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
  const glowRef = useRef(null);
  const themeRef = useRef(theme);
  themeRef.current = theme;

  useEffect(() => {
    const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const coarse = window.matchMedia && window.matchMedia("(pointer: coarse)").matches;
    const canvas = canvasRef.current;
    if (!canvas || reduce) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let rafId = 0;
    let running = !document.hidden;
    let particles = [];

    const spawn = () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: Math.random() * 1.6 + 0.5,
      vx: (Math.random() - 0.5) * 0.14,
      vy: -(Math.random() * 0.18 + 0.04),
      t: Math.random() * Math.PI * 2,
      tw: 0.008 + Math.random() * 0.018
    });

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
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
      rafId = requestAnimationFrame(draw);
    };

    resize();
    rafId = requestAnimationFrame(draw);

    const onVisibility = () => {
      running = !document.hidden;
      if (running) rafId = requestAnimationFrame(draw);
    };

    const onPointerMove = (e) => {
      if (!glowRef.current || coarse) return;
      glowRef.current.style.left = `${e.clientX}px`;
      glowRef.current.style.top = `${e.clientY}px`;
      glowRef.current.style.opacity = "1";
    };
    const onPointerLeave = () => {
      if (glowRef.current) glowRef.current.style.opacity = "0";
    };

    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", onVisibility);
    if (!coarse) {
      window.addEventListener("mousemove", onPointerMove, { passive: true });
      document.addEventListener("mouseleave", onPointerLeave);
    }

    return () => {
      running = false;
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("mousemove", onPointerMove);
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
          <circle cx="1180" cy="210" r="340" fill="none" stroke="currentColor" strokeOpacity="0.09" strokeWidth="1" />
          <circle cx="1180" cy="210" r="260" fill="none" stroke="currentColor" strokeOpacity="0.06" strokeWidth="1" strokeDasharray="3 9" />
          <circle cx="220" cy="700" r="300" fill="none" stroke="currentColor" strokeOpacity="0.07" strokeWidth="1" />
          <path d="M0 140 Q 720 60 1440 160" fill="none" stroke="currentColor" strokeOpacity="0.06" strokeWidth="1" />
        </svg>
      </div>
      <canvas ref={canvasRef} id="magicCanvas" aria-hidden="true" />
      <div ref={glowRef} id="cursorGlow" className="cursor-glow" aria-hidden="true" />
    </>
  );
}
