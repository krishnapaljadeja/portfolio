/**
 * A model of per-submission isolation: every query gets a container of its own,
 * waits in a queue when none is free, and the container is thrown away after.
 */
export type Kind = "query" | "drop";

export interface Slot {
  kind: Kind;
  age: number;
  life: number;
}

export interface Pool {
  queue: Kind[];
  slots: (Slot | null)[];
  finished: number;
  dropped: number;
}

export const newPool = (size: number): Pool => ({
  queue: [],
  slots: Array.from({ length: size }, () => null),
  finished: 0,
  dropped: 0,
});

export function submit(pool: Pool, kind: Kind, count = 1) {
  for (let i = 0; i < count; i++) pool.queue.push(kind);
}

/** Advances the pool by `dt` ms. `life` decides how long each query runs. */
export function step(pool: Pool, dt: number, life: () => number) {
  pool.slots.forEach((slot, i) => {
    if (slot) {
      slot.age += dt;
      if (slot.age < slot.life) return;
      pool.finished++;
      if (slot.kind === "drop") pool.dropped++;
      pool.slots[i] = null;
      return; // the slot stays empty for one step while its container is removed
    }
    const kind = pool.queue.shift();
    if (kind) pool.slots[i] = { kind, age: 0, life: life() };
  });
}

export const isIdle = (p: Pool) =>
  p.queue.length === 0 && p.slots.every((s) => !s);
