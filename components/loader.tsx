"use client";

import { useLenis } from "lenis/react";
import { useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { GAP, SQUARE, glyphSprite } from "@/components/top-dots";
import { LOADER_COUNT_MS, LOADER_HOLD_MS, LOADER_WIPE_MS } from "@/lib/loader-timing";

const GATHER_MS = 1100;
const HOT = "#eef3ff";
const COLS = 92;
const SWEEP_MS = 1300;
const FLY_MS = 1000;
const FLY_STAGGER_MS = 300;
const SETTLE_MS = 400;
const PITCH = SQUARE + GAP;
/** Height of the TopDots band; its mask fades dots out toward this edge. */
const TOP_BAND = 220;
const LANDING_ROWS = Math.floor((TOP_BAND * 0.65) / PITCH);
const END_MS = LOADER_COUNT_MS + LOADER_HOLD_MS + Math.max(LOADER_WIPE_MS, FLY_STAGGER_MS + FLY_MS + SETTLE_MS);

type Dot = {
  x: number;
  y: number;
  a: number;
  dx: number;
  dy: number;
  kind: number;
  g: number;
  hot: boolean;
  tu: number;
  tv: number;
  la: number;
  delay: number;
};
/** `buf` holds per-frame [x, y, size, alpha, hotAlpha, glyph] so both colour passes share one layout pass. */
const STRIDE = 6;
type Field = { cols: number; rows: number; dots: Dot[]; buf: Float32Array };
type Surface = { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; dpr: number; w: number; h: number };

function surface(canvas: HTMLCanvasElement | null, dpr: number): Surface | null {
  const ctx = canvas?.getContext("2d");
  return canvas && ctx ? { canvas, ctx, dpr, w: 0, h: 0 } : null;
}

function resizeSurface(s: Surface, w: number, h: number) {
  s.w = w;
  s.h = h;
  s.canvas.width = Math.max(1, Math.round(w * s.dpr));
  s.canvas.height = Math.max(1, Math.round(h * s.dpr));
  s.ctx.setTransform(s.dpr, 0, 0, s.dpr, 0, 0);
}

function easeInOutCubic(t: number) {
  return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
}

function formatCount(n: number) {
  if (n >= 100) return "100";
  return String(n).padStart(2, "0").padStart(3, " ");
}

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function sampleMark(img: HTMLImageElement, cols: number): Field {
  const sw = img.naturalWidth;
  const sh = img.naturalHeight;
  const probe = document.createElement("canvas");
  const fit = 200 / Math.max(sw, sh);
  probe.width = Math.max(1, Math.round(sw * fit));
  probe.height = Math.max(1, Math.round(sh * fit));
  const pctx = probe.getContext("2d", { willReadFrequently: true });
  if (!pctx) return { cols, rows: 1, dots: [], buf: new Float32Array(0) };
  pctx.drawImage(img, 0, 0, probe.width, probe.height);
  const probed = pctx.getImageData(0, 0, probe.width, probe.height);
  let minX = probe.width;
  let minY = probe.height;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < probe.height; y++) {
    for (let x = 0; x < probe.width; x++) {
      const i = (y * probe.width + x) * 4;
      const lum = probed.data[i] * 0.299 + probed.data[i + 1] * 0.587 + probed.data[i + 2] * 0.114;
      if (lum < 28) continue;
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
    }
  }
  if (maxX < minX) return { cols, rows: 1, dots: [], buf: new Float32Array(0) };
  const pad = 2;
  minX = Math.max(0, minX - pad);
  minY = Math.max(0, minY - pad);
  maxX = Math.min(probe.width - 1, maxX + pad);
  maxY = Math.min(probe.height - 1, maxY + pad);
  const cropW = (maxX - minX + 1) / probe.width;
  const cropH = (maxY - minY + 1) / probe.height;
  const rows = Math.max(10, Math.round((cols * cropH * sh) / (cropW * sw)));
  const canvas = document.createElement("canvas");
  canvas.width = cols;
  canvas.height = rows;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return { cols, rows, dots: [], buf: new Float32Array(0) };
  ctx.drawImage(img, (minX / probe.width) * sw, (minY / probe.height) * sh, cropW * sw, cropH * sh, 0, 0, cols, rows);
  const pixels = ctx.getImageData(0, 0, cols, rows).data;
  const rand = mulberry32(7);
  const dots: Dot[] = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const i = (y * cols + x) * 4;
      const lum = pixels[i] * 0.299 + pixels[i + 1] * 0.587 + pixels[i + 2] * 0.114;
      if (lum < 34) continue;
      dots.push({
        x: (x + 0.5) / cols,
        y: (y + 0.5) / rows,
        a: Math.min(1, Math.max(0.38, (lum - 34) / 150)),
        dx: (rand() - 0.5) * 0.24,
        dy: (rand() - 0.5) * 0.32,
        kind: glyphKind(Math.min(1, Math.max(0.38, (lum - 34) / 150))),
        g: Math.hypot((x + 0.5) / cols - 0.5, (y + 0.5) / rows - 0.5) * 0.4,
        hot: lum > 188,
        tu: rand(),
        tv: Math.floor(rand() ** 1.6 * LANDING_ROWS),
        la: 0.12 + rand() * 0.2,
        // Lower rows lift first, ahead of the rising sheet edge.
        delay: ((1 - (y + 0.5) / rows) * 0.7 + rand() * 0.3) * FLY_STAGGER_MS,
      });
    }
  }
  return { cols, rows, dots, buf: new Float32Array(dots.length * STRIDE) };
}

function glyphKind(a: number) {
  return a >= 0.75 ? 0 : a >= 0.55 ? 1 : a >= 0.42 ? 2 : 3;
}

function drawField(
  s: Surface,
  field: Field,
  gather: number,
  sprites: { base: HTMLCanvasElement[]; hot: HTMLCanvasElement[] },
  color: string,
  sweep: number,
  flyMs: number,
  scroll: number,
) {
  const { ctx, w, h } = s;
  ctx.clearRect(0, 0, w, h);
  const boxW = Math.min(w * 0.86, 832);
  const boxH = Math.min(h * 0.58, 512);
  const aspect = field.cols / field.rows;
  let dw = boxW;
  let dh = boxW / aspect;
  if (dh > boxH) {
    dh = boxH;
    dw = boxH * aspect;
  }
  const ox = (w - dw) / 2;
  const oy = (h - dh) / 2;
  const size = (dw / field.cols) * 0.94;
  const gridCols = Math.floor(w / PITCH);
  const buf = field.buf;
  let n = 0;
  for (const dot of field.dots) {
    const local = Math.min(1, Math.max(0, (gather - dot.g) / 0.62));
    const ease = 1 - (1 - local) ** 3;
    let x = ox + (dot.x + dot.dx * (1 - ease)) * dw;
    let y = oy + (dot.y + dot.dy * (1 - ease)) * dh;
    const band = Math.max(0, 1 - Math.abs(dot.x * 0.85 + dot.y * 0.15 - sweep) / 0.09);
    let alpha = Math.min(1, dot.a * (0.15 + 0.85 * ease) + band * 0.55);
    let s = size;
    let heat = Math.max(dot.hot ? 1 : 0, Math.min(1, band * 1.6));
    const k = Math.min(1, Math.max(0, (flyMs - dot.delay) / FLY_MS));
    if (k > 0) {
      // Fly to a cell of the TopDots grid, shrink to its square, then hand off to it.
      const e = easeInOutCubic(k);
      const ty = dot.tv * PITCH;
      const tx = Math.floor(dot.tu * gridCols) * PITCH + SQUARE / 2;
      const tyView = ty + SQUARE / 2 - scroll;
      x += (tx - x) * e + Math.sin(k * Math.PI) * dot.dx * 320;
      y += (tyView - y) * e;
      s += (SQUARE - s) * e;
      const settle = Math.min(1, Math.max(0, (flyMs - dot.delay - FLY_MS) / SETTLE_MS));
      alpha = (alpha + (dot.la * (1 - ty / TOP_BAND) - alpha) * e) * (1 - settle);
      heat *= Math.max(0, 1 - k / 0.45);
    }
    if (alpha <= 0.01) continue;
    const o = n++ * STRIDE;
    buf[o] = x - s / 2;
    buf[o + 1] = y - s / 2;
    buf[o + 2] = s;
    buf[o + 3] = alpha;
    buf[o + 4] = heat * alpha;
    // The sweep fills glyphs in as it passes.
    buf[o + 5] = band > 0.5 ? 0 : dot.kind;
  }
  // Blue pass, then white fading over it. Glyphs shrink to plain squares as they land on the TopDots grid.
  for (let pass = 0; pass < 2; pass++) {
    const set = pass ? sprites.hot : sprites.base;
    ctx.fillStyle = pass ? HOT : color;
    for (let i = 0; i < n * STRIDE; i += STRIDE) {
      const a = buf[i + 3 + pass];
      if (a < 0.01) continue;
      ctx.globalAlpha = a;
      const sz = buf[i + 2];
      if (sz < 3.5) ctx.fillRect(buf[i], buf[i + 1], sz, sz);
      else ctx.drawImage(set[buf[i + 5]], buf[i], buf[i + 1], sz, sz);
    }
  }
  ctx.globalAlpha = 1;
}

const OFF = "00000".repeat(7);
const MATRIX: Record<string, string> = {
  "0": "01110100011001110101110011000101110",
  "1": "00100011000010000100001000010001110",
  "2": "01110100010000100010001000100011111",
  "3": "11111000100010000010000011000101110",
  "4": "00010001100101010010111110001000010",
  "5": "11111100001111000001000011000101110",
  "6": "00110010001000011110100011000101110",
  "7": "11111000010001000100010000100001000",
  "8": "01110100011000101110100011000101110",
  "9": "01110100011000101111000010001001100",
  "%": "11001110100001000100010000101110011",
};

function DotGlyph({ char }: { char: string }) {
  const bits = MATRIX[char] ?? OFF;
  return (
    <span className="dot-glyph">
      {Array.from(bits, (bit, i) => (
        <i key={i} data-on={bit === "1" || undefined} style={{ transitionDelay: `${(i % 5) * 22}ms` }} />
      ))}
    </span>
  );
}

export function Loader({ mark }: { mark: string }) {
  const reduce = useReducedMotion();
  const lenis = useLenis();
  const [on, setOn] = useState(true);
  const [count, setCount] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const lenisRef = useRef(lenis);

  useEffect(() => {
    lenisRef.current = lenis;
  }, [lenis]);

  useEffect(() => {
    if (reduce) return;
    const root = rootRef.current;
    const sheet = sheetRef.current;
    const dots = surface(canvasRef.current, Math.min(window.devicePixelRatio || 1, 2));
    let raf = 0;
    let dead = false;
    let field: Field | null = null;
    let dirty = true;
    let scroll = -1;
    let released = false;
    let shown = -1;
    let shownAt = 0;
    const styles = getComputedStyle(document.documentElement);
    const color = styles.getPropertyValue("--signal").trim() || "#89b4fa";
    const kinds = [0, 1, 2, 3];
    const sprites = { base: kinds.map((k) => glyphSprite(k, color)), hot: kinds.map((k) => glyphSprite(k, HOT)) };
    const img = new Image();
    img.src = mark;
    const cols = window.innerWidth < 640 ? 64 : COLS;
    void img.decode().then(
      () => {
        if (dead) return;
        field = sampleMark(img, cols);
        dirty = true;
      },
      () => {},
    );
    // Sizes are cached here so the frame loop never reads layout.
    const resize = () => {
      if (dots) resizeSurface(dots, window.innerWidth, window.innerHeight);
      dirty = true;
    };
    resize();
    window.addEventListener("resize", resize);
    const t0 = performance.now();
    const tick = (now: number) => {
      if (dead) return;
      const elapsed = now - t0;
      const p = Math.min(1, elapsed / LOADER_COUNT_MS);
      const next = Math.min(100, Math.round(p * 100));
      if (next !== shown && (next === 100 || now - shownAt >= 280)) {
        shown = next;
        shownAt = now;
        setCount(next);
      }
      const flyMs = elapsed - LOADER_COUNT_MS - LOADER_HOLD_MS;
      const fadeT = Math.min(1, Math.max(0, flyMs / LOADER_WIPE_MS));
      const gather = Math.min(1, elapsed / GATHER_MS);
      const sweep = -0.2 + ((elapsed - GATHER_MS * 0.8) / SWEEP_MS) * 1.4;
      if (flyMs > 0 && scroll < 0) scroll = window.scrollY;
      if (dots && field && (dirty || gather < 1 || sweep < 1.3 || flyMs > 0)) {
        drawField(dots, field, gather, sprites, color, sweep, flyMs, Math.max(0, scroll));
        dirty = false;
      }
      if (flyMs > 0 && !released) {
        if (sheet) sheet.style.opacity = String(1 - easeInOutCubic(fadeT));
        if (fadeT >= 1) {
          // Sheet is gone; only the landing dots remain, so hand input back now.
          released = true;
          if (root) root.style.pointerEvents = "none";
          lenisRef.current?.start();
        }
      }
      if (elapsed < END_MS) raf = requestAnimationFrame(tick);
      else setOn(false);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      dead = true;
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, [mark, reduce]);

  useEffect(() => {
    if (!on || reduce) return;
    lenis?.stop();
    return () => lenis?.start();
  }, [lenis, on, reduce]);

  if (!on || reduce) return null;

  const label = formatCount(count);
  return (
    <div
      ref={rootRef}
      className="preloader pointer-events-auto fixed inset-0 z-[100000] overflow-hidden"
      aria-hidden
    >
      <div ref={sheetRef} className="absolute inset-0 bg-background will-change-[opacity]">
        <div
          className="dot-counter pointer-events-none absolute right-6 bottom-6 z-10 lg:right-10 lg:bottom-10"
          data-done={count === 100 || undefined}
        >
          {`${label}%`.split("").map((char, index) => (
            <DotGlyph key={index} char={char} />
          ))}
        </div>
      </div>
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
    </div>
  );
}
