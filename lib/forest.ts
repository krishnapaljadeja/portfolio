/**
 * The forest behind the page. The waterfall's pines carry on down the page:
 * every section starts below its own ridge, and wooded slopes fill the margins.
 *
 * It is painted once and then moves with the page like any other picture, so
 * scrolling never waits for it. Behind the text it stays one calm tone.
 */
import { BANK, clamp, col, dither, hash, noise } from "./pixels.ts";

interface Woods {
  /** The calm tone behind each section, from the top of the page down. By day
   *  it is the same green all the way. */
  base: number[];
  /** The treetops where each section starts, with a paler row behind them. */
  ridge: number[];
  behind: number[];
  leaf: number[];
  /** The odd tree of a lighter, yellower green. */
  pale: number[];
  /** From the near shore down into the mist. */
  mist: number[];
  bark: number;
  star: number[];
}
const DAY: Woods = {
  base: ["#d5e4d1", "#d5e4d1", "#d5e4d1", "#d5e4d1", "#d5e4d1"].map(col),
  ridge: ["#d5e4d1", "#a9c8ae", "#a3c4a8", "#9cbfa3", "#95ba9d"].map(col),
  behind: ["#d5e4d1", "#c2d6c2", "#bfd4c0", "#bcd2bd", "#b8cfba"].map(col),
  leaf: ["#4f8168", "#6b9b7b", "#8fb796", "#bad6b4"].map(col),
  pale: ["#7d9a63", "#97b077", "#b3c68f", "#d2dcae"].map(col),
  mist: ["#2f5940", "#4b7a4c", "#6f9c79", "#94b99a", "#b9d1b9"].map(col),
  bark: col("#8d7766"),
  star: [],
};
const NIGHT: Woods = {
  base: ["#0c1c26", "#0c2029", "#0d242b", "#0e272c", "#0e2a2c"].map(col),
  ridge: ["#0c1c26", "#16343f", "#173b41", "#184241", "#194a42"].map(col),
  behind: ["#0c1c26", "#102833", "#112d36", "#123237", "#133737"].map(col),
  leaf: ["#09201f", "#10322e", "#1b4c3f", "#317158"].map(col),
  pale: ["#141f18", "#20321f", "#31492b", "#48633a"].map(col),
  mist: ["#0a1c1e", "#0b1d21", "#0c1d24"].map(col),
  bark: col("#241f24"),
  star: ["#d8f3e8", "#3d7280", "#29505c"].map(col),
};

// Little things to find among the trees: [by day, by night].
const PAINT: Record<string, [number, number]> = Object.fromEntries(
  Object.entries({
    k: ["#2b2327", "#0a0d10"],
    r: ["#b8323f", "#c8505c"],
    R: ["#e0747a", "#f27a83"],
    w: ["#fbf6e6", "#cfdccf"],
    o: ["#8a6244", "#5b4238"],
    O: ["#b98a5e", "#856047"],
    y: ["#f2b04b", "#ffd27a"],
    Y: ["#fbf0b8", "#fff0b8"],
    b: ["#4b7f9b", "#5c99a2"],
  }).map(([k, pair]) => [k, pair.map(col)])
) as Record<string, [number, number]>;
const LANTERN = [".k.", "kkk", "kYk", "kyk", "kkk"];
const OWL = [
  "o...o",
  "ooooo",
  "YkOYk",
  "ooyoo",
  "oOwOo",
  "oOwOo",
  ".ooo.",
  ".k.k.",
];
const BLUEBIRD = ["..bb.", "bbbkb", ".bwwy", "..k.."];
const SQUIRREL = ["oo...o", "oOo.ok", "oO.ooo", ".oOOw.", "..oow.", "..o.o."];
const EYES = ["Y.Y"];
const CABIN = [
  ".........kk...",
  "...kkkkkkkk...",
  "..koooooooook.",
  ".koOoOoOoOoOok",
  "koooooooooooook",
  ".kOOOOOOOOOOk.",
  ".kOyYkOOkkOOk.",
  ".kOYykOOkoOOk.",
  ".kOkkkOOkoOOk.",
  ".kOOOOOOkoOOk.",
];
const TENT = [
  ".....k.....",
  "....rRr....",
  "...rrRRr...",
  "..rrrYRRr..",
  ".rrrYYYRRr.",
  "rrrryYyRRRr",
];
const DEER = [
  "o.o......",
  ".oo......",
  "okO......",
  ".OO......",
  "..OOOOOOw",
  "..OOwOOO.",
  "..OOOOOO.",
  "..o.o.oo.",
  "..o.o.oo.",
];
const LANDMARKS = [DEER, CABIN, TENT];

export interface Layout {
  /** The page in scene pixels. */
  w: number;
  h: number;
  /** Clear space on each side of the text. */
  margin: number;
  /** Where the scene above ends; the ground carries on from there. */
  top: number;
  /** The rows where a new section starts. */
  ridges: number[];
}

export function paintForest(
  canvas: HTMLCanvasElement,
  { w: W, h: H, margin, top: start, ridges }: Layout,
  night: boolean
) {
  const p = night ? NIGHT : DAY;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  const image = ctx.createImageData(W, H);
  const px = new Uint32Array(image.data.buffer);
  const set = (x: number, y: number, c: number) => {
    if (x >= 0 && y >= 0 && x < W && y < H) px[y * W + x] = c;
  };
  const last = p.base.length - 1;
  // Phones have no room beside the text, so nothing grows there, and the ground
  // keeps one tone for the panels to stand out from.
  const narrow = margin < 12;
  const ground = (tone: number) => p.base[narrow ? 0 : tone];
  // With fewer sections than tones, skip tones so the page still ends darkest.
  const toneOf = (i: number) =>
    i ? Math.max(1, last - (ridges.length - i)) : 0;

  px.fill(p.base[0]);
  ridges.forEach((row, i) => {
    px.fill(ground(toneOf(i + 1)), clamp(row, 0, H) * W);
  });

  // The shore above thins out into mist.
  if (start) {
    const deep = narrow ? 14 : 19;
    for (let y = start - 3; y < start + deep * 2; y++)
      for (let x = 0; x < W; x++) {
        const v =
          ((y - start) / deep) * p.mist.length +
          (noise(x / 16, y / 6) - 0.5) * 1.3 +
          (dither(x, y) - 0.5);
        const step = Math.max(0, Math.round(v));
        if (step === 0) {
          const bank = BANK[night ? 1 : 0];
          set(x, y, bank[noise(x / 5, y / 2) > 0.55 ? 1 : 0]);
        } else if (step <= p.mist.length) set(x, y, p.mist[step - 1]);
      }
  }

  /** Draws a sprite with its feet at `foot`. */
  const sprite = (
    rows: string[],
    x: number,
    foot: number,
    put: (x: number, y: number, c: number) => void,
    flip = false
  ) =>
    rows.forEach((row, y) => {
      for (let i = 0; i < row.length; i++)
        if (row[i] !== ".")
          put(
            x + (flip ? row.length - 1 - i : i),
            foot - rows.length + y,
            PAINT[row[i]][night ? 1 : 0]
          );
    });
  const glow = (
    x: number,
    y: number,
    r: number,
    put: (x: number, y: number, c: number) => void
  ) => {
    if (!night) return;
    for (let dy = -r; dy <= r; dy++)
      for (let dx = -r; dx <= r; dx++) {
        const near = 1 - Math.hypot(dx, dy) / r;
        if (near > 0 && dither(x + dx, y + dy) < near * 0.5)
          put(x + dx, y + dy, LAMPLIGHT);
      }
  };

  // Stars, only where there is no text to get in the way of.
  if (night)
    for (let i = 0; i < (W * H) / 260; i++) {
      const x = Math.floor(hash(i, 11) * W);
      const y = Math.floor(hash(i, 12) ** 1.3 * H);
      const gap = ridges.some((r) => y < r - 6 && y > r - 26);
      if (gap || (!narrow && (x < margin - 2 || x > W - margin + 2)))
        set(x, y, p.star[Math.floor(hash(i, 13) ** 0.5 * 2.99)]);
    }

  /** One pine, drawn from its tip down. */
  const pine = (
    x: number,
    foot: number,
    h: number,
    shade: (dx: number, y: number, half: number) => number,
    put = set
  ) => {
    for (let y = 0; y < h; y++) {
      const half = Math.floor(y * 0.22 + (y % 6) * 0.45);
      for (let dx = -half; dx <= half; dx++)
        put(x + dx, foot - h + y, shade(dx, y, half));
    }
  };

  ridges.forEach((row, i) => {
    const tone = toneOf(i + 1);
    for (const [color, lift, tall, gap, seed] of [
      [p.behind[tone], 5, 15, 8, 60],
      [p.ridge[tone], 0, 12, 10, 160],
    ]) {
      const edge = (x: number) =>
        Math.round(row - lift + (noise(x / 34, i * 7 + seed) - 0.5) * 9);
      for (let x = 0; x < W; x++)
        for (let y = edge(x); y < row + 18; y++) {
          // Mist rises out of the section below and hides the trunks.
          const mist = (y - row + 4) / 20;
          if (dither(x, y) >= mist) set(x, y, color);
          else if (y < row) set(x, y, ground(tone));
        }
      for (let k = -1; k < W / gap + 1; k++) {
        const x = Math.round((k + hash(k, seed + i)) * gap);
        const h = Math.round(tall * (0.55 + hash(k, seed + i + 9) * 0.9));
        pine(x, edge(x) + 3, h, () => color);
      }
    }
  });

  // Something stands on each ridge, to the right of where headings start.
  ridges.forEach((row, i) => {
    const rows = LANDMARKS[i % LANDMARKS.length];
    const x = Math.round(W * (0.66 + hash(i, 5) * 0.1));
    if (rows !== DEER) glow(x + 5, row, 12, set);
    sprite(rows, x, row + 5, (sx, y, c) => {
      // The mist reaches its feet too.
      if (y < row + 3 || dither(sx, y) > 0.45) set(sx, y, c);
    });
    if (rows === CABIN)
      for (let k = 0; k < 9; k++)
        if (k % 4 !== 3)
          set(
            x + 10 + Math.round(Math.sin(k / 2) * 1.2),
            row - 6 - k,
            p.behind[toneOf(i + 1)]
          );
  });

  if (narrow) return ctx.putImageData(image, 0, 0);

  // Wooded slopes down both margins: a hillock, and the pines standing on it.
  // Nothing here may reach the text.
  const grow = (x: number, y: number, c: number) => {
    if (Math.min(x, W - 1 - x) < margin - 2) set(x, y, c);
  };
  const size = Math.min(margin, 46);
  const step = Math.round(clamp(size * 1.1, 13, 38));
  const finds: (() => void)[] = [];
  for (let k = 0; k * step < H + step; k++)
    for (const side of [0, 1]) {
      const at = (from: number) => (side ? W - 1 - from : from);
      const top = Math.round(
        (k + 1 + side * 0.5 + hash(k, side + 20) * 0.4) * step
      );
      const wide = size * (0.45 + hash(k, side + 30) * 0.4);
      const pines = 3;
      for (let n = 0; n < pines; n++) {
        const from = Math.round(
          wide * ((n + hash(k * 3 + n, side + 40)) / pines) * 0.72
        );
        const h = Math.round(
          clamp(size * 1.35, 13, 50) *
            (0.55 + hash(k * 3 + n, side + 50) * 0.55)
        );
        const foot = top + Math.round((from / wide) ** 2 * 7) + 2;
        // The scene above would slice off a treetop that reached into it.
        if (start && foot - h < start + 2) continue;
        const lighter = hash(k * 3 + n, side + 60) > 0.86;
        for (let y = -2; y < 3; y++) grow(at(from), foot + y, p.bark);
        pine(
          at(from),
          foot - 1,
          h,
          (dx, y, half) => {
            // Lit from the upper left, darker under each tier.
            const light =
              1.4 -
              (dx / (half + 1)) * 0.9 -
              ((y % 6) / 6) * 0.9 +
              (hash(dx + k, y) - 0.5);
            return (lighter ? p.pale : p.leaf)[
              clamp(Math.round(light + 0.4), 0, 3)
            ];
          },
          grow
        );
        // Now and then something lives in one.
        const luck = hash(k * 3 + n, side + 80);
        const y = foot - Math.round(h * 0.45);
        const x = at(from);
        const perch = (rows: string[], drop = 0) =>
          finds.push(() => {
            const wideness = rows[0].length;
            const left = side
              ? Math.min(x - (wideness >> 1), W - wideness)
              : Math.max(0, x - (wideness >> 1));
            sprite(rows, left, y + drop, grow, !!side);
          });
        if (luck < 0.03) {
          finds.push(() =>
            glow(clamp(x, 1, W - 2), y - 1, 8, grow)
          );
          perch(LANTERN, 2);
        } else if (luck < 0.075) perch(night ? OWL : BLUEBIRD);
        else if (luck < 0.1) perch(night ? EYES : SQUIRREL);
      }
      if (start && top < start + 6) continue;
      for (let from = 0; from < wide; from++) {
        const crest = top + Math.round((from / wide) ** 2 * 7);
        const blade = hash(from + k * 50, 70) > 0.6 ? 1 : 0;
        for (let y = crest - blade; y < crest + step; y++) {
          const x = at(from);
          const depth = (y - crest) / step;
          if (dither(x, y) < depth * 1.2 + (from / wide) ** 4 * 0.6) continue;
          const light =
            y <= crest ? 2 : 1 - depth + (noise(x / 4, y / 2) - 0.5) * 1.6;
          grow(x, y, p.leaf[clamp(Math.round(light), 0, 2)]);
        }
      }
    }

  finds.forEach((draw) => draw());
  ctx.putImageData(image, 0, 0);
}
const LAMPLIGHT = col("#8a6232");
