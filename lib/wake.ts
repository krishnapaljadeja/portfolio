/**
 * The gap a hand leaves in falling water.
 *
 * While the hand is in the fall it cuts a new slice of gap every frame. Each
 * slice then behaves like the water around it: it keeps the x position it was
 * cut at, speeds up under gravity, first spreads (the water was shoved
 * sideways) and is then pulled shut again (surface tension). So the wake lags
 * behind a moving hand, narrows on its way down, and drops away when the hand
 * leaves. Units are scene pixels and seconds.
 */
export interface Slice {
  x: number;
  y: number;
  /** Half the width of the gap, and how fast that is changing. */
  half: number;
  spread: number;
  /** Increases by one per frame; a jump means the hand left in between. */
  frame: number;
}

const SHOVE = 5;
const TENSION = 17;

/** Speed after falling `depth`: v² grows in step with depth, as in free fall. */
export const fallSpeed = (depth: number, height: number) =>
  64 * Math.sqrt(Math.max(0, depth / height) + 0.05);

export const cut = (
  x: number,
  y: number,
  half: number,
  frame: number
): Slice => ({ x, y, half, spread: SHOVE, frame });

/** Moves every slice on by `dt` and drops the ones that closed or landed. */
export function flow(
  slices: Slice[],
  dt: number,
  top: number,
  bottom: number
): Slice[] {
  for (const s of slices) {
    s.y += fallSpeed(s.y - top, bottom - top) * dt;
    s.half += s.spread * dt - 0.5 * TENSION * dt * dt;
    s.spread -= TENSION * dt;
  }
  return slices.filter((s) => s.half > 0.4 && s.y < bottom + 4);
}

/** The gap at every row from `top` down, joined up between slices. */
export function gapRows(slices: Slice[], top: number, rows: number) {
  const gaps: ({ x: number; half: number } | undefined)[] = new Array(rows);
  const put = (y: number, x: number, half: number) => {
    const i = Math.round(y) - top;
    if (i >= 0 && i < rows && half > (gaps[i]?.half ?? 0))
      gaps[i] = { x, half };
  };
  slices.forEach((s, i) => {
    put(s.y, s.x, s.half);
    const next = slices[i + 1];
    if (!next || next.frame !== s.frame + 1) return;
    const n = Math.ceil(Math.abs(next.y - s.y));
    for (let k = 1; k < n; k++) {
      const t = k / n;
      put(
        s.y + (next.y - s.y) * t,
        s.x + (next.x - s.x) * t,
        s.half + (next.half - s.half) * t
      );
    }
  });
  return gaps;
}
