"use client";

import { useEffect, useRef } from "react";

/** Light snowfall over the whole page: one canvas, ~1 flake per 9k px², off for reduced motion. */
export function Snow() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    type Flake = { x: number; y: number; r: number; vy: number; drift: number; phase: number; a: number };
    let w = 0, h = 0, flakes: Flake[] = [], raf = 0, last = performance.now();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const make = (y?: number): Flake => {
      const r = Math.random() * 2.2 + 0.6;
      return { x: Math.random() * w, y: y ?? Math.random() * h, r, vy: 18 + r * 16, drift: 8 + Math.random() * 18, phase: Math.random() * 6.28, a: 0.35 + Math.random() * 0.5 };
    };
    const resize = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.min(160, Math.round((w * h) / 9000));
      flakes = Array.from({ length: n }, () => make());
    };
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = "#fff"; // canvas resize resets the context state
      for (const f of flakes) {
        f.phase += dt;
        f.y += f.vy * dt;
        f.x += Math.sin(f.phase) * f.drift * dt;
        if (f.y > h + 5) Object.assign(f, make(-5));
        if (f.x > w + 5) f.x = -5;
        if (f.x < -5) f.x = w + 5;
        ctx.globalAlpha = f.a;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, 6.283);
        ctx.fill();
      }
      raf = requestAnimationFrame(tick);
    };
    const onVis = () => {
      cancelAnimationFrame(raf);
      if (!document.hidden) { last = performance.now(); raf = requestAnimationFrame(tick); }
    };
    resize();
    raf = requestAnimationFrame(tick);
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  return <canvas ref={ref} aria-hidden className="pointer-events-none fixed inset-0 z-50 h-full w-full" />;
}
