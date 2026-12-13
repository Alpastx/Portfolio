"use client";

import { useEffect, useRef } from "react";

/** Grid cell (CSS px). The preloader lands its dots on this grid. */
export const SQUARE = 8;
export const GAP = 0;
const FRAME_MS = 100;
const ALPHA = 0.55;
/** Brightest to faintest, each drawn with the preloader glyph of matching density. */
const SHADES = ["#eef3ff", "#b4cefc", "#89b4fa", "#5a7fc4", "#34507f"];
const KINDS = [0, 1, 2, 3, 3];
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

/** Halftone glyphs, densest first: disc, ringed dot, ring, speck. Shared with the preloader. */
export function glyphSprite(kind: number, color: string, size = 48) {
  const m = size / 2;
  const sprite = document.createElement("canvas");
  sprite.width = sprite.height = size;
  const ctx = sprite.getContext("2d");
  if (!ctx) return sprite;
  ctx.fillStyle = ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1, size * 0.13);
  ctx.beginPath();
  if (kind === 0) {
    ctx.arc(m, m, size * 0.44, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 1) {
    ctx.arc(m, m, size * 0.38, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(m, m, size * 0.15, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 2) {
    ctx.arc(m, m, size * 0.36, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    ctx.arc(m, m, size * 0.2, 0, Math.PI * 2);
    ctx.fill();
  }
  return sprite;
}

function hash(ix: number, iy: number) {
  let h = Math.imul(ix, 374761393) ^ Math.imul(iy, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function noise(x: number, y: number) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  let fx = x - ix;
  let fy = y - iy;
  fx = fx * fx * (3 - 2 * fx);
  fy = fy * fy * (3 - 2 * fy);
  const a = hash(ix, iy);
  const b = hash(ix + 1, iy);
  const c = hash(ix, iy + 1);
  const d = hash(ix + 1, iy + 1);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}

/** Drifting cloud field, strongest at the top edge. `t` in ms. */
function intensity(x: number, y: number, t: number, height: number) {
  const fall = 1 - y / height;
  const broad = noise((x + t * 0.012) / 46, (y - t * 0.004) / 46);
  const fine = noise(x / 14 + 50, y / 14 + t * 0.0003);
  return fall * fall * (0.25 + 0.95 * broad) * (0.75 + 0.5 * fine);
}

export function TopDots() {
  const frameRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const frame = frameRef.current;
    const canvas = canvasRef.current;
    if (!frame || !canvas) return;
    const context = canvas.getContext("2d", { alpha: true });
    if (!context) return;

    let sprites: HTMLCanvasElement[] = [];
    let width = 0;
    let height = 0;
    let ratio = 1;
    let frameId = 0;
    let last = 0;
    let visible = true;
    let scrolling = false;
    let scrollTimer = 0;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // Ordered (Bayer) dither of the field onto the grid, like the README banner.
    const draw = (t: number) => {
      if (!width || !height) return;
      context.clearRect(0, 0, canvas.width, canvas.height);
      const cols = Math.floor(width / SQUARE);
      const rows = Math.ceil(Math.floor(height / SQUARE) * 0.72);
      const size = sprites[0]?.width;
      if (!size) return;
      for (let j = 0; j < rows; j++) {
        const y = (j + 0.5) * SQUARE;
        for (let i = 0; i < cols; i++) {
          const v = intensity((i + 0.5) * SQUARE, y, t, height);
          if (v * 0.95 <= (BAYER[(j & 3) * 4 + (i & 3)] + 0.5) / 16) continue;
          const shade = v > 0.8 ? 0 : v > 0.55 ? 1 : v > 0.35 ? 2 : v > 0.2 ? 3 : 4;
          context.drawImage(sprites[shade], Math.round(i * SQUARE * ratio), Math.round(j * SQUARE * ratio), size, size);
        }
      }
    };

    const resize = () => {
      width = frame.clientWidth;
      height = frame.clientHeight;
      ratio = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.max(1, Math.floor(width * ratio));
      canvas.height = Math.max(1, Math.floor(height * ratio));
      context.globalAlpha = ALPHA;
      const size = Math.max(2, Math.round(SQUARE * ratio));
      sprites = SHADES.map((color, shade) => glyphSprite(KINDS[shade], color, size));
      draw(performance.now());
    };

    const tick = (now: number) => {
      frameId = 0;
      if (!visible || scrolling || reduce) return;
      if (now - last >= FRAME_MS) {
        last = now;
        draw(now);
      }
      frameId = requestAnimationFrame(tick);
    };

    const arm = () => {
      if (reduce || !visible || scrolling || frameId) return;
      frameId = requestAnimationFrame(tick);
    };

    const onScroll = () => {
      scrolling = true;
      cancelAnimationFrame(frameId);
      frameId = 0;
      window.clearTimeout(scrollTimer);
      scrollTimer = window.setTimeout(() => {
        scrolling = false;
        arm();
      }, 160);
    };

    const resizeObserver = new ResizeObserver(resize);
    const intersectionObserver = new IntersectionObserver(([entry]) => {
      visible = entry?.isIntersecting ?? false;
      if (visible) arm();
      else {
        cancelAnimationFrame(frameId);
        frameId = 0;
      }
    });
    const boot = () => {
      resize();
      resizeObserver.observe(frame);
      intersectionObserver.observe(frame);
      arm();
    };
    const revealAt = (window as Window & { __revealAt?: number }).__revealAt ?? 0;
    let idleId = 0;
    const timeoutId = window.setTimeout(() => {
      const idle = window.requestIdleCallback?.(boot, { timeout: 600 });
      if (idle == null) boot();
      else idleId = idle;
    }, Math.max(0, revealAt - performance.now()));
    window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      window.clearTimeout(timeoutId);
      if (idleId) window.cancelIdleCallback(idleId);
      window.clearTimeout(scrollTimer);
      window.removeEventListener("scroll", onScroll);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      cancelAnimationFrame(frameId);
    };
  }, []);

  return (
    <div
      ref={frameRef}
      aria-hidden
      className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[220px] overflow-hidden"
      style={{
        maskImage: "linear-gradient(to bottom, black, transparent)",
        WebkitMaskImage: "linear-gradient(to bottom, black, transparent)",
      }}
    >
      <canvas ref={canvasRef} className="block h-full w-full" />
    </div>
  );
}
