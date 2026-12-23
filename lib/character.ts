/**
 * The person on the rock. They type, wave when noticed, and go for a swim when
 * clicked. Each letter maps to a day and a night colour; null is see-through,
 * which is how the cap comes off after dark.
 */
export const COLORS: Record<string, [string | null, string | null]> = {
  k: ["#17141b", "#05070b"], // hair, shoes, eyes
  K: ["#cf3f4a", "#05070b"], // cap by day, hair by night
  B: ["#8c1f2b", "#05070b"], // cap band, hair by night
  b: ["#8c1f2b", null], // the part of the brim past the hair
  n: [null, "#05070b"], // loose hair the cap would cover
  s: ["#f2d6b8", "#a99c94"],
  g: ["#f2d6b8", "#d9efe0"], // skin lit by the laptop
  r: ["#a3202e", "#7c1c2a"],
  d: ["#3c1119", "#260c14"],
  j: ["#2b3a55", "#152033"],
  l: ["#d5dee0", "#b9f0e4"],
};

const LEGS = [
  "..rrrrrrjjjjjj....",
  "..jjjjjjjjjjjjj...",
  "..jjjjjjjjjjjjj...",
  "...........jjj....",
  "...........jjj....",
  "...........jjj....",
  "...........kkkk...",
];

export const SPRITES = {
  type: [
    "...n.nn...........",
    "....KKKKKK........",
    "..nKKKKKKKK.......",
    ".nBBBBBBBBBBbbb...",
    "..kkkkkkskk.......",
    ".kkkkkksssgg......",
    "..kkkkkskssg......",
    "...kkkssssk.......",
    "....kkss..........",
    "...rrrrrr.....l...",
    "..rrrrrrrr....l...",
    "..ddddddddd..ll...",
    "..rrrrrrrrrggl....",
    "..ddddddddsllll...",
    ...LEGS,
  ],
  wave: [
    "...n.nn...........",
    "....KKKKKK........",
    "..nKKKKKKKK.......",
    ".nBBBBBBBBBB..ss..",
    "..kkkkkkkkk...ss..",
    "..kksssssk....r...",
    "..ksksskss...rr...",
    "..kssssssk..rr....",
    "...ssskss..rr.....",
    "...rrrrrrrrr..l...",
    "..rrrrrrrrr...l...",
    "..ddddddddd..ll...",
    "..rrrrrrrrr..l....",
    "..ddddddddsllll...",
    ...LEGS,
  ],
  jump: [
    "...KKKKKK...",
    "..KKKKKKKK..",
    "..BBBBBBBBbb",
    "..kkkkskss..",
    "...kkssss.ss",
    "..rrrrrrrrr.",
    ".rrrrrrjjj..",
    ".ddddddjjjj.",
    ".rrrrrjjjj..",
    "..rrrrjjjk..",
    "....jjjkk...",
  ],
  swim: [
    "...KKKKK..",
    "..KKKKKKK.",
    "bbBBBBBBB.",
    "..sskkkkk.",
    "..kskkkkk.",
    "..sssskk..",
    "ss.rrrrr..",
  ],
  laptop: ["....l", "....l", "...ll", "lllll"],
};
export type Pose = keyof typeof SPRITES;

export interface Point {
  x: number;
  y: number;
}
export interface Moment {
  pose: Pose | "under";
  /** Offset from the seat, in scene pixels. */
  at: Point;
}

const JUMP = 0.85;
const UNDER = 1.7;
const SWIM = 4.6;
export const SWIM_TIME = 5.2;
/** The moment they hit the water, and the moment they come back up. */
export const SPLASHES = [JUMP, UNDER];

const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** Where they are `t` seconds after being clicked. */
export function swimAt(t: number, entry: Point, shore: Point): Moment {
  if (t < JUMP) {
    const k = t / JUMP;
    // A thrown body: steady sideways, a parabola up and down.
    return {
      pose: "jump",
      at: { x: entry.x * k, y: entry.y * k - 4 * 26 * k * (1 - k) },
    };
  }
  if (t < UNDER) return { pose: "under", at: entry };
  if (t < SWIM) {
    const k = (t - UNDER) / (SWIM - UNDER);
    return {
      pose: "swim",
      at: {
        x: mix(entry.x, shore.x, k),
        y: mix(entry.y, shore.y, k) + Math.sin(t * 7) * 0.8,
      },
    };
  }
  const k = Math.min(1, (t - SWIM) / (SWIM_TIME - SWIM));
  return {
    pose: "jump",
    at: { x: shore.x * (1 - k), y: shore.y * (1 - k) - 4 * 12 * k * (1 - k) },
  };
}
