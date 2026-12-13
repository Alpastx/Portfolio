"use client";

import { useEffect, useRef } from "react";

const COUNT = 180;

type Star = {
  x: number;
  y: number;
  r: number;
  alpha: number;
  speed: number;
  phase: number;
};

function makeStars(): Star[] {
  const stars: Star[] = [];
  for (let i = 0; i < COUNT; i++) {
    const n = Math.sin(i * 12.9898) * 43758.5453;
    const a = n - Math.floor(n);
    const b = Math.sin(i * 78.233) * 43758.5453;
    const c = b - Math.floor(b);
    stars.push({
      x: a,
      y: c,
      r: 0.4 + (i % 5) * 0.22,
      alpha: 0.18 + (i % 7) * 0.06,
      speed: 0.35 + (i % 4) * 0.2,
      phase: a * Math.PI * 2,
    });
  }
  return stars;
}

export function Starfield() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const stars = makeStars();
    const reduceQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let reduce = reduceQuery.matches;
    let running = false;
    let raf = 0;

    let width = 0;
    let height = 0;
    let scrolling = false;
    let scrollTimer = 0;

    const draw = (time: number) => {
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = "#fff";
      for (const star of stars) {
        const flicker = reduce ? 1 : 0.55 + 0.45 * Math.sin(time * 0.001 * star.speed + star.phase);
        ctx.globalAlpha = star.alpha * flicker;
        const size = star.r * 2;
        ctx.fillRect(star.x * width, star.y * height, size, size);
      }
      ctx.globalAlpha = 1;
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const rect = canvas.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw(performance.now());
    };

    const loop = (time: number) => {
      if (!running) return;
      draw(time);
      raf = requestAnimationFrame(loop);
    };

    const start = () => {
      if (running) return;
      running = true;
      raf = requestAnimationFrame(loop);
    };

    const stop = () => {
      running = false;
      cancelAnimationFrame(raf);
    };

    const sync = () => {
      reduce = reduceQuery.matches;
      if (reduce || document.hidden || scrolling) {
        stop();
        if (!scrolling) draw(0);
        return;
      }
      start();
    };

    const onScroll = () => {
      if (!scrolling) {
        scrolling = true;
        stop();
      }
      window.clearTimeout(scrollTimer);
      scrollTimer = window.setTimeout(() => {
        scrolling = false;
        sync();
      }, 160);
    };

    const observer = new ResizeObserver(resize);
    const boot = () => {
      resize();
      observer.observe(canvas);
      sync();
    };
    const revealAt = (window as Window & { __revealAt?: number }).__revealAt ?? 0;
    let idleId = 0;
    const timeoutId = window.setTimeout(() => {
      const idle = window.requestIdleCallback?.(boot, { timeout: 600 });
      if (idle == null) boot();
      else idleId = idle;
    }, Math.max(0, revealAt - performance.now()));
    document.addEventListener("visibilitychange", sync);
    reduceQuery.addEventListener("change", sync);
    window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      window.clearTimeout(timeoutId);
      if (idleId) window.cancelIdleCallback(idleId);
      window.clearTimeout(scrollTimer);
      stop();
      observer.disconnect();
      document.removeEventListener("visibilitychange", sync);
      reduceQuery.removeEventListener("change", sync);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  return <canvas ref={ref} aria-hidden className="pointer-events-none fixed inset-0 z-0 h-dvh w-full" />;
}
