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
    const ripples = [];
    let lastX = -999;
    let lastY = -999;
    let tipGlow = 0;

    const spawn = () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: Math.random() * 1.6 + 0.5,
      vx: (Math.random() - 0.5) * 0.14,
      vy: -(Math.random() * 0.18 + 0.04),
      t: Math.random() * Math.PI * 2,
      tw: 0.008 + Math.random() * 0.018
    });

    const SPARK_COLORS_DARK = [
      [255, 244, 200],
      [255, 212, 92],
      [255, 174, 66],
      [192, 218, 255]
    ];
    const SPARK_COLORS_LIGHT = [
      [184, 118, 16],
      [216, 150, 32],
      [148, 72, 18],
      [126, 94, 42]
    ];

    const spawnSparks = (x, y, count = 3, burst = false) => {
      if (!sCtx || coarse) return;
      for (let i = 0; i < count; i++) {
        const angle = burst ? (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45 : Math.random() * Math.PI * 2;
        const speed = burst ? 0.9 + Math.random() * 1.9 : 0.18 + Math.random() * 0.72;
        const colorIdx = Math.random() < 0.86 ? Math.floor(Math.random() * 3) : 3;
        sparks.push({
          x: x + (Math.random() - 0.5) * 4,
          y: y + (Math.random() - 0.5) * 4,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed + (burst ? 0.04 : 0.18),
          size: (burst ? 2.6 : 1.7) + Math.random() * 2.1,
          life: 1,
          decay: (burst ? 0.022 : 0.024) + Math.random() * 0.018,
          phase: Math.random() * Math.PI * 2,
          spin: (Math.random() - 0.5) * 0.12,
          rot: Math.random() * Math.PI,
          colorIdx,
          star: Math.random() > 0.3
        });
      }
      if (burst) {
        ripples.push({ x, y, r: 2, maxR: 26, life: 1 });
      }
      if (sparks.length > 140) {
        sparks.splice(0, sparks.length - 140);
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
        const palette = dark ? SPARK_COLORS_DARK : SPARK_COLORS_LIGHT;

        if (tipGlow > 0.02 && lastX > -100) {
          tipGlow *= 0.9;
          const lumos = sCtx.createRadialGradient(lastX, lastY, 0, lastX, lastY, 18);
          lumos.addColorStop(0, dark ? `rgba(255, 240, 178, ${tipGlow * 0.42})` : `rgba(218, 152, 34, ${tipGlow * 0.26})`);
          lumos.addColorStop(1, "rgba(255, 232, 148, 0)");
          sCtx.fillStyle = lumos;
          sCtx.beginPath();
          sCtx.arc(lastX, lastY, 18, 0, Math.PI * 2);
          sCtx.fill();
        }

        for (let i = ripples.length - 1; i >= 0; i--) {
          const rp = ripples[i];
          rp.r += (rp.maxR - rp.r) * 0.16;
          rp.life -= 0.05;
          if (rp.life <= 0) {
            ripples.splice(i, 1);
            continue;
          }
          sCtx.strokeStyle = dark
            ? `rgba(255, 224, 130, ${rp.life * 0.55})`
            : `rgba(176, 114, 20, ${rp.life * 0.45})`;
          sCtx.lineWidth = 1.2;
          sCtx.beginPath();
          sCtx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
          sCtx.stroke();
        }

        for (let i = sparks.length - 1; i >= 0; i--) {
          const s = sparks[i];
          s.x += s.vx;
          s.y += s.vy;
          s.vx *= 0.985;
          s.vy += 0.015;
          s.rot += s.spin;
          s.phase += 0.22;
          s.life -= s.decay;
          if (s.life <= 0) {
            sparks.splice(i, 1);
            continue;
          }
          const twinkle = 0.72 + Math.sin(s.phase) * 0.28;
          const a = s.life * twinkle * (dark ? 0.96 : 0.88);
          const r = s.size * (0.35 + s.life * 0.7);
          const [cr, cg, cb] = palette[s.colorIdx];

          sCtx.save();
          sCtx.translate(s.x, s.y);
          const halo = sCtx.createRadialGradient(0, 0, 0, 0, 0, r * 2.5);
          halo.addColorStop(0, `rgba(${cr}, ${cg}, ${cb}, ${a * 0.45})`);
          halo.addColorStop(1, `rgba(${cr}, ${cg}, ${cb}, 0)`);
          sCtx.fillStyle = halo;
          sCtx.beginPath();
          sCtx.arc(0, 0, r * 2.5, 0, Math.PI * 2);
          sCtx.fill();

          sCtx.rotate(s.rot);
          if (s.star) {
            sCtx.fillStyle = `rgba(${cr}, ${cg}, ${cb}, ${a})`;
            sCtx.beginPath();
            sCtx.moveTo(0, -r * 1.6);
            sCtx.lineTo(r * 0.3, -r * 0.3);
            sCtx.lineTo(r * 1.6, 0);
            sCtx.lineTo(r * 0.3, r * 0.3);
            sCtx.lineTo(0, r * 1.6);
            sCtx.lineTo(-r * 0.3, r * 0.3);
            sCtx.lineTo(-r * 1.6, 0);
            sCtx.lineTo(-r * 0.3, -r * 0.3);
            sCtx.closePath();
            sCtx.fill();
            sCtx.fillStyle = dark ? `rgba(255, 255, 245, ${a * 0.9})` : `rgba(255, 246, 206, ${a * 0.85})`;
            sCtx.beginPath();
            sCtx.arc(0, 0, r * 0.28, 0, Math.PI * 2);
            sCtx.fill();
          } else {
            sCtx.fillStyle = `rgba(${cr}, ${cg}, ${cb}, ${a})`;
            sCtx.beginPath();
            sCtx.arc(0, 0, r * 0.62, 0, Math.PI * 2);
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
      tipGlow = 1;
      if (lastX < -100) {
        lastX = e.clientX;
        lastY = e.clientY;
        spawnSparks(e.clientX, e.clientY, 2, false);
        return;
      }
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      const dist = Math.hypot(dx, dy);
      if (dist >= 5) {
        const steps = Math.min(4, Math.max(1, Math.floor(dist / 12)));
        for (let step = 1; step <= steps; step++) {
          const t = step / steps;
          spawnSparks(lastX + dx * t, lastY + dy * t, 2, false);
        }
        lastX = e.clientX;
        lastY = e.clientY;
      }
    };
    const onPointerDown = (e) => {
      if (coarse) return;
      tipGlow = 1;
      spawnSparks(e.clientX, e.clientY, 10, true);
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
      </div>
      <canvas ref={canvasRef} id="magicCanvas" aria-hidden="true" />
      <canvas ref={sparkCanvasRef} id="wandSparkCanvas" aria-hidden="true" />
      <div ref={glowRef} id="cursorGlow" className="cursor-glow" aria-hidden="true" />
    </>
  );
}
