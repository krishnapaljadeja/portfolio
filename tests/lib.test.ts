import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, existsSync } from "node:fs";
import { newBreaker, request, tick } from "../lib/breaker.ts";
import { newPool, submit, step, isIdle } from "../lib/sandbox.ts";

import { cut, fallSpeed, flow, gapRows, type Slice } from "../lib/wake.ts";

import { COLORS, SPRITES, SWIM_TIME, swimAt } from "../lib/character.ts";

test("sprites are even grids of known colours", () => {
  for (const [name, rows] of Object.entries(SPRITES))
    for (const row of rows) {
      assert.equal(row.length, rows[0].length, `${name}: ${row}`);
      for (const c of row) assert.ok(c === "." || COLORS[c], `${name}: ${c}`);
    }
});

test("a swim starts and ends on the rock without jumps in between", () => {
  const go = (t: number) => swimAt(t, { x: 60, y: 14 }, { x: 19, y: 2 });
  assert.deepEqual(go(0).at, { x: 0, y: 0 });
  assert.ok(Math.abs(go(SWIM_TIME).at.x) + Math.abs(go(SWIM_TIME).at.y) < 1e-9);
  for (let t = 0; t < SWIM_TIME; t += 0.01) {
    const [a, b] = [go(t).at, go(t + 0.01).at];
    assert.ok(Math.hypot(a.x - b.x, a.y - b.y) < 4, `jump at ${t}`);
  }
});

test("a swipe down leaves one unbroken cut", () => {
  let s: Slice[] = [];
  for (let i = 0; i < 25; i++) s.push(cut(20, 20 + i * 3, 5, i));
  s = flow(s, 0.04, 0, 120);
  const rows = gapRows(s, 0, 121);
  for (let y = 25; y < 90; y++) assert.ok(rows[y], `hole at row ${y}`);
});

test("water speeds up on the way down", () => {
  assert.ok(fallSpeed(80, 100) > fallSpeed(20, 100));
});

test("a gap spreads, closes and disappears by itself", () => {
  let s: Slice[] = [cut(10, 20, 5, 1)];
  let widest = 0;
  let frames = 0;
  while (s.length && frames++ < 200) {
    widest = Math.max(widest, s[0].half);
    s = flow(s, 0.04, 0, 1000);
  }
  assert.ok(widest > 5 && widest < 7);
  assert.ok(frames > 15 && frames < 60, `${frames} frames`);
});

test("the wake trails behind a moving hand and detaches when it leaves", () => {
  let s: Slice[] = [];
  for (let i = 0; i < 12; i++) {
    s = flow(s, 0.04, 0, 120);
    s.push(cut(20 + i, 40, 5, i));
  }
  const rows = gapRows(s, 0, 121);
  assert.equal(rows[40]!.x, 31);
  assert.ok(rows[55]!.x < rows[42]!.x);
  for (let y = 41; y < 55; y++) assert.ok(rows[y], `hole at row ${y}`);
  for (let i = 0; i < 5; i++) s = flow(s, 0.04, 0, 120);
  assert.equal(gapRows(s, 0, 121)[40], undefined);
});

const opts = { threshold: 3, cooldown: 1000 };

test("breaker opens after three failures and stops calling the primary", () => {
  let b = newBreaker();
  for (let i = 0; i < 3; i++) {
    const r = request(b, false, i, opts);
    assert.equal(r.answeredBy, "fallback");
    assert.equal(r.triedPrimary, true);
    b = r.breaker;
  }
  assert.equal(b.state, "open");
  // Even though the primary is back, it is left alone during the cooldown.
  assert.equal(request(b, true, 500, opts).triedPrimary, false);
});

test("a success resets the failure count", () => {
  let b = request(newBreaker(), false, 0, opts).breaker;
  b = request(b, true, 1, opts).breaker;
  assert.equal(b.failures, 0);
});

test("after the cooldown one request decides", () => {
  const open = { state: "open" as const, failures: 3, openedAt: 0 };
  assert.equal(tick(open, 999, 1000).state, "open");
  assert.equal(tick(open, 1000, 1000).state, "half-open");
  assert.equal(request(open, true, 1000, opts).breaker.state, "closed");
  const again = request(open, false, 1000, opts).breaker;
  assert.equal(again.state, "open");
  assert.equal(again.openedAt, 1000);
});

test("every submission runs once and a DROP TABLE only ends its own container", () => {
  const p = newPool(4);
  submit(p, "query", 20);
  submit(p, "drop");
  let steps = 0;
  while (!isIdle(p) && steps++ < 500) {
    step(p, 10, () => 30);
    assert.ok(p.slots.filter(Boolean).length <= 4);
  }
  assert.equal(p.finished, 21);
  assert.equal(p.dropped, 1);
});

test("project files are complete and unique", () => {
  const dir = new URL("../content/projects/", import.meta.url);
  const all = readdirSync(dir).map((f) =>
    JSON.parse(readFileSync(new URL(f, dir), "utf8"))
  );
  assert.equal(new Set(all.map((p) => p.slug)).size, all.length);
  assert.equal(new Set(all.map((p) => p.order)).size, all.length);
  for (const p of all) {
    assert.match(p.slug, /^[a-z0-9-]+$/);
    assert.ok(p.summary && p.description && p.features.length, p.name);
    for (const link of [p.url, p.github])
      assert.ok(link === "" || /^https?:\/\/[^/]+\/?.*/.test(link), p.name);
    assert.notEqual(p.github, "https://github.com/");
    // A project cannot link to code and also call it private.
    assert.ok(!(p.github && p.codePrivate), p.name);
    if (p.shot)
      assert.ok(existsSync(new URL("../public" + p.shot, import.meta.url)));
  }
});
