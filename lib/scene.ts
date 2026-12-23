/**
 * The waterfall at the top of the site. Everything is generated: two static
 * layers (day and night) are painted at most once per size, then each frame copies the
 * right one and draws the moving water, mist and fireflies over it.
 */
import { BANK, clamp, col, dither, hash, noise, type Box } from "./pixels.ts";
import { cut, fallSpeed, flow, gapRows, type Slice } from "./wake.ts";
import {
  COLORS,
  SPLASHES,
  SPRITES,
  SWIM_TIME,
  swimAt,
  type Point,
  type Pose,
} from "./character.ts";

interface Palette {
  sky: number[];
  ridges: number[];
  rock: number[];
  leaf: number[];
  bark: number;
  fall: number[];
  pool: number[];
  bank: number[];
  foam: number;
}

const DAY: Palette = {
  sky: ["#bfdcd6", "#cbe3d8", "#d8ead9", "#e5f1dc", "#f1f7df"].map(col),
  ridges: ["#c9decb", "#aecbb8", "#8db3a2"].map(col),
  rock: ["#263f4c", "#34525f", "#476872", "#5f8186", "#7d9c9a"].map(col),
  leaf: ["#1d4238", "#2d5c46", "#467a54", "#6c9b62"].map(col),
  bark: col("#5b4238"),
  fall: ["#a9d3d3", "#cde8e2", "#e8f6ea", "#fbfff0"].map(col),
  pool: ["#3b7a82", "#4b8d92", "#66a5a4", "#93c4bb"].map(col),
  bank: BANK[0],
  foam: col("#fbfff0"),
};

const NIGHT: Palette = {
  sky: ["#0a1826", "#0d1f2f", "#112938", "#163442", "#1d414d"].map(col),
  ridges: ["#17343f", "#132c37", "#10252f"].map(col),
  rock: ["#0b1a23", "#11242f", "#19313d", "#23414c", "#33565f"].map(col),
  leaf: ["#0a1f20", "#102d2a", "#184036", "#265747"].map(col),
  bark: col("#241f24"),
  fall: ["#3d7280", "#5c99a2", "#8cc3c4", "#c8ebe2"].map(col),
  pool: ["#102f3c", "#163d4a", "#22525d", "#3f7c82"].map(col),
  bank: BANK[1],
  foam: col("#d8f3e8"),
};

interface Fall {
  x: number;
  w: number;
  top: number;
}

interface Drop {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** The water surface this drop falls back to. */
  floor: number;
}

type Draw = (rows: string[], x: number, y: number, inWater?: boolean) => void;

export interface Scene {
  frame(time: number, night: number): void;
  pointer(x: number, y: number): void;
  leave(): void;
  splash(x: number, y: number): void;
  /** Whether a point is on falling water. */
  onFall(x: number, y: number): boolean;
  /** The box around the character, for the button laid over it. */
  readonly person: Box;
  notice(noticed: boolean): void;
  swim(): void;
  /** The dog asleep beside them, and what it does about being noticed. */
  readonly dog: Box;
  stir(awake: boolean): void;
  pet(): void;
}

export function createScene(
  canvas: HTMLCanvasElement,
  W: number,
  H: number,
  /** Where text sits, so no star is drawn behind a letter. */
  quiet: Box[] = []
): Scene {
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  const image = ctx.createImageData(W, H);
  const out = new Uint32Array(image.data.buffer);

  const tall = W / H < 1;
  const poolY = Math.round(H * (tall ? 0.84 : 0.79));

  // Cliff outline, as a stepped height for every column.
  const steps: [number, number][] = tall
    ? [
        [0.2, 1],
        [0.36, 0.87],
        [0.52, 0.8],
        [0.86, 0.73],
        [1.1, 0.69],
      ]
    : [
        [0.47, 1],
        [0.53, 0.72],
        [0.62, 0.5],
        [0.84, 0.34],
        [1.1, 0.28],
      ];
  const cliff = new Int16Array(W);
  for (let x = 0; x < W; x++) {
    const u = x / W + (noise(x / 9, 3) - 0.5) * 0.02;
    const level = steps.find(([edge]) => u < edge)![1];
    cliff[x] =
      level === 1 ? H : Math.round(poolY * level + (noise(x / 7, 9) - 0.5) * 5);
  }

  const fallAt = (u: number, w: number): Fall => {
    const x = Math.round(W * u);
    return { x, w, top: cliff[clamp(x, 0, W - 1)] - 1 };
  };
  const falls: Fall[] = tall
    ? [fallAt(0.69, Math.round(W * 0.17)), fallAt(0.44, 5)]
    : [fallAt(0.73, Math.round(W * 0.075)), fallAt(0.575, 7), fallAt(0.925, 9)];

  // The near shore runs along the whole bottom edge, so the river ends in
  // ground, and the forest under the scene carries on from there.
  const shore = clamp((H - poolY) * 0.32, 8, 17);
  const bankTop = (x: number) => {
    const u = x / W;
    const edge = tall ? 0.52 : 0.46;
    const slope = clamp((u - edge + 0.12) / 0.16, 0, 1);
    const near = H - shore + (noise(x / 19, 44) - 0.5) * 7;
    return Math.round(
      Math.min(
        near,
        H * (tall ? 0.88 : 0.84) +
          (noise(x / 13, 40) - 0.5) * 4 +
          slope * slope * H * 0.2
      )
    );
  };

  function paint(p: Palette, night: boolean) {
    const px = new Uint32Array(W * H);
    const set = (x: number, y: number, c: number) => {
      if (x >= 0 && y >= 0 && x < W && y < H) px[y * W + x] = c;
    };

    // Sky, banded and dithered.
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const v = (y / (poolY * 0.9)) * (p.sky.length - 1);
        const i = Math.floor(v + dither(x, y) * 0.9);
        px[y * W + x] = p.sky[clamp(i, 0, p.sky.length - 1)];
      }
    if (night) {
      for (let i = 0; i < (W * H) / 420; i++) {
        const x = Math.floor(hash(i, 1) * W);
        const y = Math.floor(hash(i, 2) ** 1.4 * poolY * 0.62);
        if (
          quiet.some(
            (b) => x >= b.x && y >= b.y && x < b.x + b.w && y < b.y + b.h
          )
        )
          continue;
        set(x, y, hash(i, 3) > 0.75 ? p.foam : p.fall[0]);
      }
    }
    // Sun or moon.
    const mx = Math.round(W * (tall ? 0.8 : 0.5));
    const my = Math.round(H * (tall ? 0.13 : 0.2));
    const mr = Math.round(Math.min(W, H) * 0.055);
    for (let y = -mr; y <= mr; y++)
      for (let x = -mr; x <= mr; x++) {
        if (x * x + y * y > mr * mr) continue;
        const bite = (x + mr * 0.55) ** 2 + (y + mr * 0.3) ** 2 < mr * mr;
        if (night && bite) continue;
        set(mx + x, my + y, p.foam);
      }

    // Pine ridges, getting nearer.
    p.ridges.forEach((c, layer) => {
      const base = poolY * (0.6 + layer * 0.13);
      const gap = 7 + layer * 3;
      for (let x = 0; x < W; x++) {
        const y0 = Math.round(base + (noise(x / 40, layer * 7) - 0.5) * 22);
        for (let y = y0; y < poolY; y++) set(x, y, c);
      }
      for (let i = -1; i < W / gap + 1; i++) {
        const tx = Math.round(i * gap + hash(i, layer + 50) * gap);
        const ty = base + (noise(tx / 40, layer * 7) - 0.5) * 22;
        const h = Math.round(
          (10 + hash(i, layer + 60) * 14) * (1 + layer * 0.35)
        );
        for (let y = 0; y < h; y++) {
          const tier = 5 + layer;
          const half = Math.floor((y / h) * h * 0.22 + (y % tier) * 0.45);
          for (let x = -half; x <= half; x++)
            set(tx + x, Math.round(ty - h + y + 3), c);
        }
      }
      // Mist settling between the ridges.
      for (let y = Math.round(base + 12); y < poolY; y++)
        for (let x = 0; x < W; x++)
          if (dither(x, y) < ((y - base - 12) / (poolY - base)) * 0.7)
            set(x, y, p.ridges[Math.max(0, layer - 1)]);
    });

    // Rock face: facets lit from the upper left, with ledges and cracks.
    const rock = (x: number, y: number) =>
      noise(x / 11 + y / 40, y / 8) * 0.65 +
      noise(x / 4.5, y / 3.5) * 0.25 +
      noise(x / 26, y / 19) * 0.6;
    for (let x = 0; x < W; x++)
      for (let y = cliff[x]; y < poolY; y++) {
        const lit = (rock(x, y) - rock(x - 2, y - 2)) * 5;
        const depth = (y - cliff[x]) / (poolY - cliff[x] + 1);
        const edge = x > 1 && cliff[x - 2] > y ? 1 : 0;
        const crack = Math.abs(noise(x / 8, y / 21 + 70) - 0.5) < 0.022;
        let tone = 2.1 - lit + edge - depth * 1.1 + (dither(x, y) - 0.5) * 0.5;
        if (crack) tone -= 1.4;
        set(x, y, p.rock[clamp(Math.round(tone), 0, 4)]);
      }

    // Foliage: clumps of small leaves, lighter toward the upper left.
    const bush = (cx: number, cy: number, r: number, seed: number) => {
      for (let y = -r; y <= r; y++)
        for (let x = -r * 1.5; x <= r * 1.5; x++) {
          const xi = Math.round(cx + x);
          const yi = Math.round(cy + y);
          const n = noise(xi / 2.6 + seed, yi / 2.1);
          const d = Math.hypot(x / 1.5, y) / r;
          if (d > 0.62 + n * 0.5) continue;
          const tone = 1.7 - (x / 1.5 + y * 1.6) / r + (n - 0.5) * 2.6;
          set(xi, yi, p.leaf[clamp(Math.round(tone), 0, 3)]);
        }
    };
    for (let x = 0; x < W; x++) {
      if (cliff[x] >= poolY) continue;
      // Moss hanging over the lip.
      const hang = 1 + Math.floor(noise(x / 3, 20) * 6);
      for (let y = -1; y < hang; y++)
        set(
          x,
          cliff[x] + y,
          p.leaf[
            clamp(2 - Math.floor(y / 2) + (hash(x, y) > 0.7 ? 1 : 0), 0, 3)
          ]
        );
      if (hash(x, 77) > 0.86) bush(x, cliff[x] - 1, 3 + hash(x, 78) * 5, x);
      if (hash(x, 88) > 0.93) {
        const y = cliff[x] + hash(x, 89) * (poolY - cliff[x]);
        bush(x, y, 2 + hash(x, 90) * 4, x);
      }
    }
    // One old tree on the highest ledge.
    if (!tall) {
      const tx = Math.round(W * 0.865);
      const ty = cliff[tx];
      const th = Math.round(H * 0.09);
      for (let y = 0; y < th + 4; y++) {
        const w = 1 + Math.floor((y / th) ** 3 * 2.6);
        for (let x = -w; x <= w; x++)
          set(tx + x + Math.round(Math.sin(y / 7) * 2), ty - th + y, p.bark);
      }
      const r = H * 0.058;
      bush(tx - r * 1.3, ty - th + 3, r * 0.75, 5);
      bush(tx + r * 1.4, ty - th + 2, r * 0.85, 9);
      bush(tx, ty - th - r * 0.4, r, 13);
    }

    // Pool.
    for (let y = poolY; y < H; y++)
      for (let x = 0; x < W; x++) {
        const t = (y - poolY) / (H - poolY);
        const v = noise(x / 12, y / 1.4) * 1.5 + t * 1.2 - 0.3;
        px[y * W + x] = p.pool[clamp(Math.floor(v + dither(x, y) * 0.5), 0, 2)];
      }

    // Near bank, with grass, and the rock the character sits on.
    for (let x = 0; x < W; x++) {
      const y0 = bankTop(x);
      const blade = hash(x, 31) > 0.55 ? Math.floor(hash(x, 32) * 4) : 0;
      for (let y = y0 - blade; y < H; y++) {
        const d = y - y0;
        const tone =
          d < 1
            ? 2
            : d < 4
              ? 1 + (hash(x, y) > 0.6 ? 1 : 0)
              : noise(x / 5, y / 2) > 0.55
                ? 1
                : 0;
        set(x, y, p.bank[tone]);
      }
    }
    // Bushes and flowers along the near shore.
    for (let x = Math.round(W * 0.3); x < W; x++) {
      const y = bankTop(x);
      if (hash(x, 33) > 0.88) bush(x, y + 2, 2 + hash(x, 34) * 3, x);
      if (hash(x, 35) > 0.93)
        set(x, y + 3 + Math.floor(hash(x, 36) * 4), night ? p.fall[1] : p.foam);
    }
    const sx = seat.x;
    const sy = seat.y;
    for (let y = 0; y < 9; y++)
      for (let x = -2 - (y >> 2); x < 15 + (y >> 1); x++)
        if (!(y === 0 && (x < 0 || x > 12)))
          set(
            sx + x,
            sy + y,
            p.rock[clamp(4 - (y >> 1) - (hash(x >> 1, y) > 0.6 ? 1 : 0), 0, 4)]
          );
    return px;
  }

  const seat = { x: 0, y: 0 };
  seat.x = Math.round(W * (tall ? 0.16 : 0.345));
  seat.y = bankTop(seat.x + 6) - 6;

  // Painting is the slow part, so the other time of day waits until it's needed.
  const den = { x: Math.max(1, seat.x - (tall ? 18 : 23)), y: 0 };
  den.y = bankTop(den.x + 6) + 2;

  const layers: (Uint32Array | undefined)[] = [];
  const layer = (night: 0 | 1) =>
    (layers[night] ??= paint(night ? NIGHT : DAY, !!night));
  const palettes = [DAY, NIGHT];

  // Which columns are hidden behind the bank, so water never covers it.
  const front = new Int16Array(W);
  for (let x = 0; x < W; x++) front[x] = bankTop(x) - 4;

  // The hand follows the pointer with a little lag, so the water never jumps.
  let target: { x: number; y: number } | null = null;
  let hand: { x: number; y: number } | null = null;
  let reach = 0;
  const counts = falls.map(() => 0);
  const wakes: Slice[][] = falls.map(() => []);
  const drops: Drop[] = [];

  let noticed = false;
  let swimStart = -1;
  let stirred = false;
  let petted = -9;
  // Where they land in the pool, and where they climb out, from the seat.
  const entry: Point = {
    x: Math.round(W * (tall ? 0.4 : 0.19)),
    y: Math.round(poolY + (H - poolY) * 0.3) - seat.y,
  };
  const landing: Point = { x: 19, y: poolY + 3 - seat.y };
  const inks = Object.fromEntries(
    Object.entries(COLORS).map(([k, pair]) => [k, pair.map((c) => c && col(c))])
  );

  function burst(x: number, y: number, size: number) {
    ripples.push({ x, y, t: now });
    for (let i = 0; i < size; i++)
      drops.push({
        x: x + (Math.random() - 0.5) * 8,
        y,
        vx: (Math.random() - 0.5) * 46,
        vy: -20 - Math.random() * 34,
        floor: y + 1,
      });
  }
  const ripples: { x: number; y: number; t: number }[] = [];
  let now = 0;

  /** Half-width of the hand inside a fall; thin falls get a smaller gap. */
  const handSize = (f: Fall) => Math.min(5, f.w * 0.3) * reach;

  const inFall = (f: Fall, x: number, y: number) =>
    y > f.top + 2 && y < poolY - 2 && Math.abs(x - f.x) <= f.w * 0.65;

  function moveHand(dt: number) {
    if (target) hand ??= { ...target };
    const from = hand && { ...hand };
    if (target && hand) {
      const ease = 1 - Math.exp(-dt * 16);
      hand.x += (target.x - hand.x) * ease;
      hand.y += (target.y - hand.y) * ease;
      reach = Math.min(1, reach + dt * 6);
    } else {
      hand = null;
      reach = 0;
    }
    falls.forEach((f, i) => {
      wakes[i] = flow(wakes[i], dt, f.top, poolY);
      // A skipped number marks a break, so separate cuts are never joined.
      counts[i]++;
      if (!hand || !from) return;
      const size = handSize(f);
      // Cut along the whole path since the last frame, so a quick swipe leaves
      // one long slit. After that the slices fall and close by themselves.
      const steps = Math.max(
        1,
        Math.ceil(Math.hypot(hand.x - from.x, hand.y - from.y) / 3)
      );
      let touching = false;
      for (let k = 1; k <= steps; k++) {
        const x = from.x + ((hand.x - from.x) * k) / steps;
        const y = from.y + ((hand.y - from.y) * k) / steps;
        touching = inFall(f, x, y);
        if (touching) wakes[i].push(cut(x, y, size, counts[i]++));
      }
      if (touching) counts[i]--;
      if (!touching) return;
      // Water that hits the hand is thrown up and outward, then falls.
      const speed = fallSpeed(hand.y - f.top, poolY - f.top);
      for (let k = 0; k < 2 && drops.length < 70; k++) {
        const side = Math.random() < 0.5 ? -1 : 1;
        drops.push({
          x: hand.x + side * size * (0.5 + Math.random() * 0.5),
          y: hand.y - size * 0.6,
          vx: side * speed * (0.1 + Math.random() * 0.35),
          vy: -speed * Math.random() * 0.45,
          floor: poolY,
        });
      }
    });
    for (let i = drops.length - 1; i >= 0; i--) {
      const d = drops[i];
      d.vy += 90 * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      if (d.vy > 0 && d.y > d.floor) drops.splice(i, 1);
    }
  }

  function drawDog(time: number, draw: Draw) {
    const since = time - petted;
    const happy = since >= 0 && since < 2.6;
    // It wakes for a visitor, and to keep an eye on a swimmer.
    if (!happy && !stirred && swimStart < 0) {
      const breath = Math.sin(time * 1.5) > 0.3 ? 1 : 0;
      const [back, ...rest] = SPRITES.sleep;
      if (breath) draw([back], den.x, den.y - 6);
      draw(rest, den.x, den.y - 5);
      return;
    }
    const hop =
      since >= 0 && since < 1.2 ? Math.abs(Math.sin(since * 7.8)) * 5 : 0;
    const wag = Math.sin(time * (happy ? 26 : 9)) > 0;
    draw(SPRITES[wag ? "wag" : "sit"], den.x, den.y - 11 - Math.round(hop));
    if (happy)
      for (let i = 0; i < 3; i++) {
        const t = since - i * 0.45;
        if (t > 0 && t < 1.5)
          draw(
            SPRITES.heart,
            den.x + 3 + i * 4 + Math.sin(t * 5 + i) * 1.5,
            den.y - 17 - t * 10
          );
      }
  }

  let splashed = 0;
  function drawPerson(
    time: number,
    plot: (x: number, y: number, c: number) => void,
    night: number
  ) {
    const drawRows: Draw = (rows, ox, oy, inWater = false) =>
      rows.forEach((row, y) => {
        for (let x = 0; x < row.length; x++) {
          if (row[x] === ".") continue;
          const px = Math.round(ox) + x;
          const py = Math.round(oy) + y;
          if (inWater && py >= front[clamp(px, 0, W - 1)]) continue;
          const dark = night >= 1 || (night > 0 && dither(px, py) < night);
          const ink = inks[row[x]][dark ? 1 : 0];
          if (ink) plot(px, py, ink as number);
        }
      });

    const draw = (name: Pose, ox: number, oy: number, inWater = false) =>
      drawRows(SPRITES[name], ox, oy, inWater);
    drawDog(time, drawRows);

    const t = time - swimStart;
    if (swimStart < 0 || t >= SWIM_TIME) {
      swimStart = -1;
      if (noticed) {
        // Only the hand moves: redraw it a pixel to either side.
        const side = Math.sin(time * 11) > 0 ? 1 : 0;
        draw("wave", seat.x, seat.y - 17);
        const skin = inks.s[night > 0.5 ? 1 : 0] as number;
        // A blink closes the top half of both eyes.
        if (time % 2.4 < 0.14)
          for (const eye of [4, 7]) plot(seat.x + eye, seat.y - 12, skin);
        for (let y = 0; y < 2; y++)
          plot(seat.x + 13 + side * 3, seat.y - 14 + y, skin);
      } else {
        draw("type", seat.x, seat.y - 17);
        // A finger lifts now and then, with pauses to think.
        if (Math.sin(time * 0.7) > -0.4 && Math.sin(time * 17) > 0)
          plot(seat.x + 12, seat.y - 6, inks.g[night > 0.5 ? 1 : 0] as number);
      }
      return;
    }

    draw("laptop", seat.x + 3, seat.y - 4);
    while (splashed < SPLASHES.length && t >= SPLASHES[splashed]) {
      burst(seat.x + entry.x + 5, seat.y + entry.y, splashed ? 8 : 46);
      splashed++;
    }
    const { pose, at } = swimAt(t, entry, landing);
    if (pose === "under") return;
    if (pose === "swim") {
      const x = seat.x + at.x;
      const y = seat.y + at.y;
      draw("swim", x, y - 6, true);
      // A small bow wave.
      for (let i = -2; i < 13; i++)
        if (noise(i / 2 + time * 5, 4) > 0.45) {
          const px = Math.round(x) + i;
          if (y + 1 < front[clamp(px, 0, W - 1)])
            plot(px, Math.round(y) + 1, palettes[night > 0.5 ? 1 : 0].foam);
        }
    } else draw("jump", seat.x + at.x + 2, seat.y + at.y - 11);
  }

  function frame(time: number, night: number) {
    const dt = clamp(time - now, 0, 0.1);
    now = time;
    moveHand(dt);
    if (night <= 0) out.set(layer(0));
    else if (night >= 1) out.set(layer(1));
    else {
      const day = layer(0);
      const dark = layer(1);
      for (let y = 0, i = 0; y < H; y++)
        for (let x = 0; x < W; x++, i++)
          out[i] = dither(x, y) < night ? dark[i] : day[i];
    }

    const pal = (x: number, y: number) =>
      palettes[night >= 1 || (night > 0 && dither(x, y) < night) ? 1 : 0];
    const plot = (x: number, y: number, c: number) => {
      if (x >= 0 && y >= 0 && x < W && y < H) out[y * W + x] = c;
    };

    falls.forEach((f, index) => {
      const height = poolY - f.top;
      const gaps = gapRows(wakes[index], f.top, height + 1);
      // The highest slice is the top of the gap, whichever way the hand went.
      const head = wakes[index].reduce(
        (a, b) => (b.y < a.y ? b : a),
        wakes[index][0]
      );
      for (let y = f.top; y <= poolY; y++) {
        const t = (y - f.top) / height;
        const half = (f.w / 2) * (1 + t * 0.35);
        const gap = gaps[y - f.top];
        for (let dx = -Math.ceil(half) - 3; dx <= half + 3; dx++) {
          const x = f.x + dx;
          // The water pushed out of the gap has to go somewhere: the fall bulges.
          const ragged =
            half +
            (noise(x * 0.9, y / 5 - time * 5) - 0.5) * 2.2 +
            (gap ? gap.half * 0.3 : 0);
          if (Math.abs(dx) > ragged) continue;
          let edge = 0;
          if (gap) {
            const off = Math.abs(x - gap.x);
            // Uneven edges that travel down with the water.
            const wobble = (noise(x + 60, y / 4 - time * 6) - 0.5) * 1.6;
            const inside = off < gap.half + wobble;
            // A hand is round, so the gap starts as a curve. It keeps that shape
            // as it falls away, because its highest slice stays its top.
            const crown =
              off < head.half
                ? head.y + head.half - Math.sqrt(head.half ** 2 - off * off)
                : -1;
            if (inside && y > crown) {
              // A few threads of water still run through the gap.
              if (noise(x * 1.7 + 9, y / 7 - time * 5) < 0.8) continue;
            } else if (off < gap.half + 2.5) edge = 1.3;
          }
          // Streaks accelerate as they fall.
          const fallY = Math.sqrt(t + 0.05) * height * 0.9;
          const v =
            noise(x / 1.5, fallY / 9 - time * 3.2) * 2.6 +
            noise(x / 4 + 30, fallY / 20 - time * 2) * 1.6 +
            edge -
            (Math.abs(dx) > half - 1.5 ? 0.9 : 0);
          plot(x, y, pal(x, y).fall[clamp(Math.floor(v), 0, 3)]);
        }
      }
    });

    // Moving glints on the pool.
    for (let y = poolY; y < H; y += 1)
      for (let x = 0; x < W; x++) {
        if (y >= front[x]) continue;
        const v = noise(
          x / 9 + time * 0.35,
          y / 1.2 + Math.sin(time * 0.6 + y) * 0.25
        );
        if (v > 0.8) plot(x, y, pal(x, y).pool[3]);
      }

    // Foam and mist where the water lands.
    for (const f of falls) {
      const reach = f.w * 1.1 + 5;
      for (let dx = -reach; dx <= reach; dx++) {
        const x = Math.round(f.x + dx);
        const k = 1 - Math.abs(dx) / reach;
        const lift = k * (4 + f.w * 0.35);
        for (let y = Math.round(poolY - lift); y < poolY + 3 + k * 4; y++) {
          if (y >= front[clamp(x, 0, W - 1)]) continue;
          const n = noise(x / 3.2, y / 2.4 + time * (y < poolY ? 1.4 : -1.1));
          if (n * k > 0.34 + dither(x, y) * 0.3)
            plot(x, y, y < poolY ? pal(x, y).fall[2] : pal(x, y).foam);
        }
      }
    }

    // Ripples from clicks.
    for (let i = ripples.length - 1; i >= 0; i--) {
      const r = ripples[i];
      const age = time - r.t;
      if (age > 1.6 || age < 0) {
        ripples.splice(i, 1);
        continue;
      }
      for (const radius of [age * 17, age * 17 - 6]) {
        if (radius < 1) continue;
        for (let a = 0; a < 6.283; a += 0.7 / radius) {
          const x = Math.round(r.x + Math.cos(a) * radius);
          const y = Math.round(r.y + Math.sin(a) * radius * 0.32);
          if (
            y >= poolY &&
            y < front[clamp(x, 0, W - 1)] &&
            dither(x, y) > age / 1.7
          )
            plot(x, y, pal(x, y).foam);
        }
      }
    }
    drawPerson(time, plot, night);

    for (const d of drops) {
      const x = Math.round(d.x);
      const y = Math.round(d.y);
      plot(x, y, pal(x, y).foam);
    }

    // Fireflies come out over the bank after dark.
    if (night > 0.6)
      for (let i = 0; i < 14; i++) {
        const x = Math.round(
          hash(i, 200) * W * 0.6 + Math.sin(time * 0.4 + i * 2) * 7
        );
        const y = Math.round(
          H * (0.62 + hash(i, 201) * 0.25) + Math.cos(time * 0.5 + i) * 5
        );
        const on = Math.sin(time * 1.3 + i * 1.9);
        if (on > 0.1) plot(x, y, on > 0.6 ? FIREFLY : FIREFLY_DIM);
      }

    ctx.putImageData(image, 0, 0);
  }

  return {
    frame,
    pointer(x, y) {
      target = { x, y };
    },
    leave() {
      target = null;
    },
    splash(x, y) {
      if (y >= poolY && ripples.length < 8) ripples.push({ x, y, t: now });
    },
    onFall: (x, y) => falls.some((f) => inFall(f, x, y)),
    person: { x: seat.x - 1, y: seat.y - 19, w: 20, h: 25 },
    dog: { x: den.x - 1, y: den.y - 13, w: 16, h: 15 },
    stir(on) {
      stirred = on;
    },
    pet() {
      petted = now;
    },
    notice(on) {
      noticed = on;
    },
    swim() {
      if (swimStart >= 0) return;
      swimStart = now;
      splashed = 0;
    },
  };
}

const FIREFLY = col("#f4f0a0");
const FIREFLY_DIM = col("#8d9a62");
