/** The clearing at the bottom of the page: a camp fire, and something else. */
import { clamp, col, dither, hash, noise, type Box } from "./pixels.ts";

const pair = (day: string, night: string) => [col(day), col(night)] as const;
const GRASS = [
  pair("#5d8a68", "#091a1c"),
  pair("#74a178", "#0f2826"),
  pair("#8db88a", "#193b32"),
  pair("#a9cc9f", "#2a5a47"),
];
const ROCK = [
  pair("#5f8186", "#11242f"),
  pair("#7d9c9a", "#19313d"),
  pair("#9bb6af", "#23414c"),
  pair("#b9cfc4", "#33565f"),
];
const PINES = [pair("#a5c7ab", "#12302f"), pair("#83ae8d", "#173f39")];
const FIRE = [
  pair("#a3202e", "#a3202e"),
  pair("#dd6b35", "#dd6b35"),
  pair("#f2b04b", "#f2b04b"),
  pair("#fbf0b8", "#fbf0b8"),
];
const LOG = pair("#5b4238", "#3a2a26");
const FIRELIGHT = col("#6b4a2c");
const FIREFLY = col("#f4f0a0");
const CHEST: Record<string, readonly [number, number]> = {
  k: pair("#3a2420", "#120c0e"),
  w: pair("#8a5a3c", "#4a3029"),
  W: pair("#a9744a", "#6a4636"),
  g: pair("#d9a441", "#b98a3c"),
  G: pair("#f7d774", "#f4e08a"),
  r: pair("#a3202e", "#c8505c"),
};
const CLOSED = [
  "..kkkkkkkkkkkk..",
  ".kWWWWggggWWWWk.",
  "kWwwwwggggwwwwWk",
  "kwwwwwggggwwwwwk",
  "kkkkkkgkkgkkkkkk",
  "kgWWWWgkkgWWWWgk",
  "kgwwwwggggwwwwgk",
  "kgwwwwwwwwwwwwgk",
  "kgWWWWWWWWWWWWgk",
  "kgwwwwwwwwwwwwgk",
  "kkkkkkkkkkkkkkkk",
];
const OPEN = [
  "..kkkkkkkkkkkk..",
  ".kwwwwggggwwwwk.",
  "kwkkkkkkkkkkkkwk",
  "kwkkkkkkkkkkkkwk",
  "kkkkGkkkGGkkkkkk",
  "kkGGGrGGGGGGgGkk",
  "kGGgGGGrGGgGGGGk",
  "kkkkkkkkkkkkkkkk",
  "kgWWWWgkkgWWWWgk",
  "kgwwwwggggwwwwgk",
  "kgwwwwwwwwwwwwgk",
  "kgWWWWWWWWWWWWgk",
  "kkkkkkkkkkkkkkkk",
];

export interface Clearing {
  frame(time: number, night: number): void;
  open(on: boolean): void;
  readonly chest: Box;
}

export function createClearing(
  canvas: HTMLCanvasElement,
  W: number,
  H: number,
  chestX: number
): Clearing {
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  const image = ctx.createImageData(W, H);
  const out = new Uint32Array(image.data.buffer);

  const ground = (x: number) =>
    Math.round(H - 11 - noise(x / 24, 3) * 6 - noise(x / 7, 8) * 1.6);
  const chest: Box = { x: chestX, y: ground(chestX + 8) - 8, w: 16, h: 11 };

  function paint(n: 0 | 1) {
    const px = new Uint32Array(W * H);
    const set = (x: number, y: number, c: number) => {
      if (x >= 0 && y >= 0 && x < W && y < H) px[y * W + x] = c;
    };
    // Two rows of pines close the clearing in.
    PINES.forEach((c, row) => {
      const gap = 9 + row * 5;
      for (let i = -1; i < W / gap + 1; i++) {
        const cx = Math.round((i + hash(i, 40 + row)) * gap);
        const tall = Math.round(
          (26 - row * 4) * (0.6 + hash(i, 42 + row) * 0.5)
        );
        // Leave the sky open over the fire and the chest.
        if (row && cx > chestX - 34 && cx < chestX + 24) continue;
        const foot = H - 9;
        for (let y = 0; y < tall; y++) {
          const half = Math.floor(y * 0.22 + (y % 6) * 0.45);
          for (let x = -half; x <= half; x++)
            set(cx + x, foot - tall + y, c[n]);
        }
        for (let y = foot; y < H; y++) set(cx, y, c[n]);
      }
    });
    // Boulders sit behind the grass, clear of the camp.
    for (let i = 0; i < W / 26; i++) {
      const cx = Math.round((i + hash(i, 1)) * 26);
      const r = 4 + hash(i, 2) * 8;
      if (cx > chestX - 34 - r && cx < chestX + 22 + r) continue;
      const cy = ground(clamp(cx, 0, W - 1)) + 2;
      for (let y = -Math.ceil(r); y < 4; y++)
        for (let x = -Math.ceil(r * 1.4); x <= r * 1.4; x++) {
          const d = Math.hypot(x / 1.4, y) / r;
          if (d > 0.86 + noise((cx + x) / 3, y / 3) * 0.2) continue;
          const tone =
            1.5 -
            (x / 1.4 + y * 1.5) / r +
            (noise((cx + x) / 3, y / 2 + i) - 0.5) * 1.8;
          set(cx + x, cy + y, ROCK[clamp(Math.round(tone), 0, 3)][n]);
        }
    }
    for (let x = 0; x < W; x++) {
      const top = ground(x);
      for (let y = top; y < H; y++) {
        const ripple = noise(x / 9, y / 1.3) * 1.6;
        const tone =
          y === top
            ? 3
            : 2.3 - (y - top) / 6 + (ripple - 0.8) + (dither(x, y) - 0.5);
        set(x, y, GRASS[clamp(Math.round(tone), 0, 3)][n]);
      }
      if (hash(x, 60) > 0.94) {
        const y = top + 2 + Math.floor(hash(x, 61) * 6);
        set(x, y, ROCK[3][n]);
        set(x + 1, y, ROCK[2][n]);
        set(x, y + 1, ROCK[1][n]);
      }
    }
    return px;
  }
  const layers: (Uint32Array | undefined)[] = [];
  const layer = (n: 0 | 1) => (layers[n] ??= paint(n));

  // Grass grows in tufts, but never in front of the camp.
  const blades: { x: number; h: number; phase: number }[] = [];
  for (let x = 0; x < W; x++) {
    if (x > chestX - 30 && x < chestX + 20) continue;
    if (noise(x / 9, 90) < 0.42 || hash(x, 92) < 0.3) continue;
    blades.push({ x, h: 2 + hash(x, 91) * 5, phase: x / 9 });
  }
  const fireX = chestX - 17;
  const fireY = ground(fireX) + 1;

  let isOpen = false;
  let openedAt = 0;
  let now = 0;
  function frame(time: number, night: number) {
    now = time;
    if (night <= 0 || night >= 1) out.set(layer(night >= 1 ? 1 : 0));
    else {
      const day = layer(0);
      const dark = layer(1);
      for (let i = 0; i < out.length; i++)
        out[i] = dither(i % W, (i / W) | 0) < night ? dark[i] : day[i];
    }
    const n = night > 0.5 ? 1 : 0;
    const plot = (x: number, y: number, c: number) => {
      if (x >= 0 && y >= 0 && x < W && y < H) out[y * W + x] = c;
    };
    for (const b of blades) {
      const root = ground(b.x);
      for (let k = 0; k < b.h; k++) {
        const sway = Math.sin(time * 1.1 + b.phase) * (k / b.h) * 1.4;
        plot(Math.round(b.x + sway), root - k, GRASS[k > b.h / 2 ? 3 : 2][n]);
      }
    }

    // Firelight on the ground around it, after dark.
    if (n)
      for (let y = fireY - 14; y < fireY + 7; y++)
        for (let x = fireX - 24; x <= fireX + 24; x++) {
          const d = Math.hypot((x - fireX) / 1.7, y - fireY + 3) / 14;
          const flicker = 0.3 + noise(time * 4, 1) * 0.08;
          if (d < 1 && dither(x, y) < (1 - d) * flicker) plot(x, y, FIRELIGHT);
        }
    for (let x = -4; x <= 4; x++) {
      plot(fireX + x, fireY + (x > 0 ? 0 : 1), LOG[n]);
      plot(fireX + x, fireY + (x > 0 ? 1 : 0), LOG[n]);
    }
    for (let x = -3; x <= 3; x++) {
      const tall =
        (9 - x * x * 0.75) * (0.55 + noise(x / 1.6 + 9, time * 5) * 0.75);
      for (let k = 0; k < tall; k++) {
        const heat = 3.4 - (k / tall) * 2.6 - Math.abs(x) * 0.55;
        plot(fireX + x, fireY - 1 - k, FIRE[clamp(Math.round(heat), 0, 3)][n]);
      }
    }
    for (let i = 0; i < 3; i++) {
      const t = (time * 0.45 + i / 3) % 1;
      plot(
        Math.round(fireX + Math.sin(t * 7 + i * 2) * 3),
        Math.round(fireY - 8 - t * 20),
        FIRE[t < 0.5 ? 2 : 1][n]
      );
    }
    if (n)
      for (let i = 0; i < clamp(W / 22, 6, 16); i++) {
        const on = Math.sin(time * 1.2 + i * 1.9);
        if (on > 0.15)
          plot(
            Math.round(hash(i, 200) * W + Math.sin(time * 0.4 + i * 2) * 6),
            Math.round(
              H * (0.2 + hash(i, 201) * 0.5) + Math.cos(time * 0.5 + i) * 4
            ),
            FIREFLY
          );
      }

    const sprite = isOpen ? OPEN : CLOSED;
    const y0 = chest.y + chest.h - sprite.length;
    if (isOpen) {
      // Gold light spills up out of it.
      const grown = Math.min(1, (time - openedAt) * 2.5);
      for (let y = y0 - 14; y < y0 + 6; y++)
        for (let x = chest.x - 12; x < chest.x + 28; x++) {
          const d = Math.hypot((x - chest.x - 7.5) / 1.3, y - y0 - 4) / 15;
          if (dither(x, y) < (0.62 - d) * grown) plot(x, y, CHEST.g[n]);
        }
    }
    sprite.forEach((row, y) => {
      for (let x = 0; x < row.length; x++)
        if (row[x] !== ".") plot(chest.x + x, y0 + y, CHEST[row[x]][n]);
    });
    // The grass has begun to grow over it.
    for (let x = -2; x < 18; x++) {
      const up = Math.floor(hash(x + 5, 70) * 2 + (x < 3 || x > 13 ? 1.4 : 0));
      for (let k = 0; k <= up; k++)
        plot(chest.x + x, chest.y + chest.h - k, GRASS[k === up ? 3 : 2][n]);
    }
    if (isOpen)
      for (let i = 0; i < 5; i++) {
        const t = (time * 0.7 + i / 5) % 1;
        plot(
          Math.round(chest.x + 2 + hash(i, 80) * 12 + Math.sin(t * 6 + i) * 2),
          Math.round(y0 + 3 - t * 16),
          CHEST.G[n]
        );
      }
    else if (time % 5 < 0.5) {
      // Now and then the lock catches the light.
      const t = time % 5;
      const r = t < 0.12 || t > 0.38 ? 1 : 2;
      for (let k = -r; k <= r; k++) {
        plot(chest.x + 7 + k, chest.y + 5, CHEST.G[n]);
        plot(chest.x + 7, chest.y + 5 + k, CHEST.G[n]);
      }
    }
    ctx.putImageData(image, 0, 0);
  }
  return {
    frame,
    chest,
    open(on) {
      isOpen = on;
      openedAt = now;
    },
  };
}
