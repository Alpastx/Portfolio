"use client";

import { useReducedMotion } from "motion/react";
import { useEffect, useRef } from "react";

const SRC = "/wallhaven-6ly3q6.jpg";
const DESKTOP = 768;
const SOLID_FROM = 0.6;
const DURATION = 2800;
const FLIGHT = 0.55;
const RADIUS = 110;
const PUSH = 5;
const SPRING = 0.07;
const DAMPING = 0.82;

function smoothstep(a: number, b: number, x: number) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

function density(y: number) {
  return smoothstep(0.04, SOLID_FROM, y) ** 1.6;
}

function gaussian() {
  const u = 1 - Math.random();
  const v = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

type Dots = {
  count: number;
  sx: Float32Array;
  sy: Float32Array;
  tx: Float32Array;
  ty: Float32Array;
  delay: Float32Array;
  color: Uint32Array;
  ox: Float32Array;
  oy: Float32Array;
  vx: Float32Array;
  vy: Float32Array;
};

export function PixelFooter() {
  const rootRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reduce = useReducedMotion() === true;

  useEffect(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!root || !canvas || !ctx) return;

    const sampler = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    if (!sampler) return;

    const img = new Image();
    img.decoding = "async";
    img.src = SRC;

    let dots: Dots | null = null;
    let frame: ImageData | null = null;
    let pixels = new Uint32Array(0);
    let progress = reduce ? 1 : 0;
    let pitch = 5;
    let dot = 3;
    let played = false;
    let visible = false;
    let raf = 0;
    const pointer = { x: 0, y: 0, active: false };

    const place = () => {
      const parent = root.parentElement;
      if (!parent) return;
      root.style.marginLeft = `${-parent.getBoundingClientRect().left}px`;
      root.style.width = `${document.documentElement.clientWidth}px`;
    };

    const build = () => {
      place();
      const rect = root.getBoundingClientRect();
      const w = Math.max(1, Math.round(rect.width));
      const h = Math.max(1, Math.round(rect.height));
      canvas.width = w;
      canvas.height = h;
      frame = ctx.createImageData(w, h);
      pixels = new Uint32Array(frame.data.buffer);

      const desktop = w >= DESKTOP;
      pitch = desktop ? 5 : 3;
      dot = desktop ? 3 : 2;
      const cols = Math.floor(w / pitch);
      const rows = Math.floor(h / pitch);
      sampler.canvas.width = cols;
      sampler.canvas.height = rows;
      const scale = Math.max(cols / img.width, rows / img.height);
      const sw = cols / scale;
      const sh = rows / scale;
      sampler.drawImage(img, (img.width - sw) / 2, img.height - sh, sw, sh, 0, 0, cols, rows);
      const src = sampler.getImageData(0, 0, cols, rows).data;

      const keep: number[] = [];
      for (let row = 0; row < rows; row++) {
        const d = density((row + 0.5) / rows);
        for (let col = 0; col < cols; col++) {
          if (Math.random() < d) keep.push(row * cols + col);
        }
      }

      const count = keep.length;
      const next: Dots = {
        count,
        sx: new Float32Array(count),
        sy: new Float32Array(count),
        tx: new Float32Array(count),
        ty: new Float32Array(count),
        delay: new Float32Array(count),
        color: new Uint32Array(count),
        ox: new Float32Array(count),
        oy: new Float32Array(count),
        vx: new Float32Array(count),
        vy: new Float32Array(count),
      };
      const cx = w * 0.5;
      const cy = h * 0.78;
      for (let i = 0; i < count; i++) {
        const cell = keep[i];
        const col = cell % cols;
        const row = (cell - col) / cols;
        const y = (row + 0.5) / rows;
        const stray = (1 - density(y)) * 4;
        next.tx[i] = (col + Math.round(gaussian() * stray)) * pitch;
        next.ty[i] = (row + Math.round(gaussian() * stray)) * pitch;
        next.sx[i] = cx + gaussian() * w * 0.16;
        next.sy[i] = cy + gaussian() * h * 0.12;
        next.delay[i] = (1 - y) * 0.3 + Math.random() * (1 - FLIGHT - 0.3);
        const o = cell * 4;
        next.color[i] = (255 << 24) | (src[o + 2] << 16) | (src[o + 1] << 8) | src[o];
      }
      dots = next;
    };

    const paint = () => {
      if (!dots || !frame) return false;
      const { width: w, height: h } = frame;
      const { count, sx, sy, tx, ty, delay, color, ox, oy, vx, vy } = dots;
      const rect = canvas.getBoundingClientRect();
      const mx = pointer.x - rect.left;
      const my = pointer.y - rect.top;
      const hover = pointer.active && mx > -RADIUS && my > -RADIUS && mx < w + RADIUS && my < h + RADIUS;
      let moving = false;
      pixels.fill(0);
      for (let i = 0; i < count; i++) {
        const local = Math.min(1, Math.max(0, (progress - delay[i]) / FLIGHT));
        const e = 1 - (1 - local) ** 4;
        const bx = sx[i] + (tx[i] - sx[i]) * e;
        const by = sy[i] + (ty[i] - sy[i]) * e;

        if (hover) {
          const dx = bx + ox[i] - mx;
          const dy = by + oy[i] - my;
          const d2 = dx * dx + dy * dy;
          if (d2 < RADIUS * RADIUS && d2 > 0.01) {
            const d = Math.sqrt(d2);
            const f = (1 - d / RADIUS) ** 2 * PUSH;
            vx[i] += (dx / d) * f;
            vy[i] += (dy / d) * f;
          }
        }
        if (vx[i] || vy[i] || ox[i] || oy[i]) {
          vx[i] = (vx[i] - ox[i] * SPRING) * DAMPING;
          vy[i] = (vy[i] - oy[i] * SPRING) * DAMPING;
          ox[i] += vx[i];
          oy[i] += vy[i];
          if (Math.abs(ox[i]) + Math.abs(oy[i]) + Math.abs(vx[i]) + Math.abs(vy[i]) < 0.05) {
            ox[i] = oy[i] = vx[i] = vy[i] = 0;
          } else moving = true;
        }

        const x = Math.round(bx + ox[i]);
        const y = Math.round(by + oy[i]);
        if (x < 0 || y < 0 || x > w - dot || y > h - dot) continue;
        const c = color[i];
        for (let dy = 0; dy < dot; dy++) {
          const row = (y + dy) * w + x;
          for (let dx = 0; dx < dot; dx++) pixels[row + dx] = c;
        }
      }
      ctx.putImageData(frame, 0, 0);
      return moving || hover;
    };

    let start = 0;
    let lastPaint = 0;
    const tick = (now: number) => {
      raf = 0;
      if (progress >= 1 && document.documentElement.classList.contains("is-scrolling")) {
        pointer.active = false;
        return;
      }
      if (progress >= 1 && pointer.active && now - lastPaint < 32) {
        raf = requestAnimationFrame(tick);
        return;
      }
      lastPaint = now;
      if (start) progress = Math.min(1, (now - start) / DURATION);
      const busy = paint();
      if (progress < 1 || busy) raf = requestAnimationFrame(tick);
    };
    const wake = () => {
      if (!raf && played && visible) raf = requestAnimationFrame(tick);
    };

    const play = () => {
      if (played) return;
      played = true;
      if (reduce) {
        progress = 1;
        paint();
        return;
      }
      start = performance.now();
      wake();
    };

    const onPointerMove = (event: PointerEvent) => {
      if (!visible || document.documentElement.classList.contains("is-scrolling")) {
        pointer.active = false;
        return;
      }
      const bounds = root.getBoundingClientRect();
      const near =
        event.clientX >= bounds.left - RADIUS &&
        event.clientX <= bounds.right + RADIUS &&
        event.clientY >= bounds.top - RADIUS &&
        event.clientY <= bounds.bottom + RADIUS;
      if (!near) {
        if (!pointer.active) return;
        pointer.active = false;
        wake();
        return;
      }
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      pointer.active = true;
      wake();
    };
    const onPointerLeave = () => {
      pointer.active = false;
      wake();
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry) return;
        visible = entry.isIntersecting;
        if (entry.intersectionRatio >= 0.35) play();
      },
      { threshold: [0, 0.35] },
    );

    const onResize = () => {
      if (!img.naturalWidth) return;
      build();
      paint();
    };

    const onLoad = () => {
      build();
      if (reduce) paint();
      io.observe(root);
    };

    if (img.complete && img.naturalWidth) onLoad();
    else img.addEventListener("load", onLoad, { once: true });
    window.addEventListener("resize", onResize);
    if (!reduce) {
      window.addEventListener("pointermove", onPointerMove, { passive: true });
      document.documentElement.addEventListener("pointerleave", onPointerLeave);
    }

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      img.removeEventListener("load", onLoad);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onPointerMove);
      document.documentElement.removeEventListener("pointerleave", onPointerLeave);
    };
  }, [reduce]);

  return (
    <section
      ref={rootRef}
      aria-hidden
      className="pointer-events-none relative z-0 -mb-28 h-[125vw] md:-mt-[48vh] md:h-[min(100vh,1080px)] md:min-h-96"
    >
      <canvas ref={canvasRef} className="block h-full w-full [image-rendering:pixelated]" />
    </section>
  );
}
