/** The small tools every pixel scene on the site is painted with. */
type RGB = [number, number, number];

const hex = (h: string): RGB => [
  parseInt(h.slice(1, 3), 16),
  parseInt(h.slice(3, 5), 16),
  parseInt(h.slice(5, 7), 16),
];
// Canvas pixels are little-endian ABGR.
const pack = ([r, g, b]: RGB) => ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0;
export const col = (h: string) => pack(hex(h));

const BAYER = [
  0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36,
  14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22, 3, 35, 11, 43, 1, 33, 9, 41,
  51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23,
  61, 29, 53, 21,
].map((v) => (v + 0.5) / 64);
export const dither = (x: number, y: number) => BAYER[(y & 7) * 8 + (x & 7)];

export function hash(x: number, y: number) {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
export function noise(x: number, y: number) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const u = x - xi;
  const v = y - yi;
  const a = u * u * (3 - 2 * u);
  const b = v * v * (3 - 2 * v);
  const top = hash(xi, yi) * (1 - a) + hash(xi + 1, yi) * a;
  const bot = hash(xi, yi + 1) * (1 - a) + hash(xi + 1, yi + 1) * a;
  return top * (1 - b) + bot * b;
}
export const clamp = (v: number, a: number, b: number) =>
  Math.min(b, Math.max(a, v));

/** Grassy ground by day and by night, from the soil up to the lit blades. */
export const BANK = [
  ["#1f4034", "#2f5940", "#4b7a4c"].map(col),
  ["#091a1c", "#0f2826", "#193b32"].map(col),
];

/** How many screen pixels one drawn pixel covers. */
export const pixelScale = (width: number, height: number) =>
  // A phone on its side is wide but short, so it needs small pixels too.
  Math.min(width, height) < 500 || width < 700
    ? 3
    : Math.max(4, Math.round(width / 380));

/** A rectangle in scene pixels. */
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
