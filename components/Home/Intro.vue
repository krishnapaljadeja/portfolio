<template>
  <section class="hero" aria-labelledby="name">
    <canvas
      ref="canvas"
      aria-hidden="true"
      @pointermove="move"
      @pointerdown="press"
      @pointerleave="scene?.leave()"
      @pointercancel="scene?.leave()"
    ></canvas>
    <div ref="words" class="wrap words">
      <h1 id="name" class="display">Jadeja Krishnapal</h1>
      <p>
        Full-stack developer in Bengaluru, now an SDE intern at Orizon Labs and
        previously at Eli Lilly. I build backends, developer tools and AI
        products.
      </p>
      <div class="actions">
        <a
          class="btn btn-main"
          :href="site.resume"
          target="_blank"
          rel="noopener"
          >Read my résumé</a
        >
        <a class="btn" href="#contact">Get in touch</a>
      </div>
    </div>
    <button
      v-if="person"
      type="button"
      class="person"
      :class="{ hinting }"
      :style="person"
      aria-label="Send the character for a swim"
      @pointerenter="scene?.notice(true)"
      @pointerleave="scene?.notice(false)"
      @focus="scene?.notice(true)"
      @blur="scene?.notice(false)"
      @click="swim"
    >
      <span v-if="!swimming" aria-hidden="true"
        >Hi! {{ touchy ? "Tap" : "Click" }} me</span
      >
    </button>
    <button
      v-if="dog"
      type="button"
      class="person"
      :style="dog"
      aria-label="Pet the dog"
      @pointerenter="scene?.stir(true)"
      @pointerleave="scene?.stir(false)"
      @focus="scene?.stir(true)"
      @blur="scene?.stir(false)"
      @click="scene?.pet()"
    ></button>
  </section>
</template>

<script setup lang="ts">
import { SWIM_TIME } from "~/lib/character";
import { pixelScale, type Box } from "~/lib/pixels";
import { createScene, type Scene } from "~/lib/scene";

const { site } = useAppConfig();
const colorMode = useColorMode();
const canvas = ref<HTMLCanvasElement>();
const words = ref<HTMLElement>();
const scene = shallowRef<Scene>();

// Both are drawn on the canvas; these place real buttons over them.
const person = ref<Record<string, string>>();
const dog = ref<Record<string, string>>();
let scale = 4;
let raf = 0;
let last = 0;
let night = 1;
let visible = true;
let still = false;
let size = "";
const cleanup: (() => void)[] = [];

const target = () => (colorMode.value === "dark" ? 1 : 0);

function build() {
  const el = canvas.value!;
  const { width, height, left, top } = el.getBoundingClientRect();
  if (!width || !height) return;
  scale = pixelScale(width, height);
  const W = Math.ceil(width / scale);
  const H = Math.ceil(height / scale);
  if (size === `${W}x${H}`) return;
  size = `${W}x${H}`;
  const quiet = [...words.value!.querySelectorAll("h1, p")].map((e) => {
    // Measure the letters, not the block, which can be far wider.
    const range = document.createRange();
    range.selectNodeContents(e);
    const box = range.getBoundingClientRect();
    return {
      x: (box.left - left) / scale - 2,
      y: (box.top - top) / scale - 1,
      w: box.width / scale + 4,
      h: box.height / scale + 2,
    };
  });
  scene.value = createScene(el, W, H, quiet);
  scene.value.frame(still ? 3 : performance.now() / 1000, night);
  placePerson();
}
const swimming = ref(false);
// Without a mouse there is nothing to hover, so the character waves once.
const touchy = ref(false);
const hinting = ref(false);
function hint() {
  touchy.value = matchMedia("(hover: none)").matches;
  if (!touchy.value) return;
  const show = (on: boolean) => {
    if (swimming.value) return;
    hinting.value = on;
    scene.value?.notice(on);
  };
  const start = setTimeout(() => show(true), 2000);
  const end = setTimeout(() => show(false), 7000);
  cleanup.push(
    () => clearTimeout(start),
    () => clearTimeout(end)
  );
}
function swim() {
  if (swimming.value) return;
  swimming.value = true;
  hinting.value = false;
  scene.value?.notice(false);
  scene.value?.swim();
  setTimeout(() => (swimming.value = false), SWIM_TIME * 1000);
}
function placePerson() {
  const over = (box?: Box) =>
    box && !still
      ? {
          left: `${box.x * scale}px`,
          top: `${box.y * scale}px`,
          width: `${box.w * scale}px`,
          height: `${box.h * scale}px`,
        }
      : undefined;
  person.value = over(scene.value?.person);
  dog.value = over(scene.value?.dog);
}

function loop(t: number) {
  raf = requestAnimationFrame(loop);
  // Pixel art reads better at a low frame rate, and it is kinder to batteries.
  if (t - last < 40) return;
  const dt = Math.min(100, t - last) / 900;
  last = t;
  const goal = target();
  night += Math.sign(goal - night) * Math.min(dt, Math.abs(goal - night));
  scene.value?.frame(t / 1000, night);
}
function run() {
  cancelAnimationFrame(raf);
  if (visible && !still && !document.hidden) raf = requestAnimationFrame(loop);
}

const at = (e: PointerEvent): [number, number] => [
  e.offsetX / scale,
  e.offsetY / scale,
];
const move = (e: PointerEvent) => scene.value?.pointer(...at(e));
function press(e: PointerEvent) {
  scene.value?.pointer(...at(e));
  scene.value?.splash(...at(e));
}

// A swipe that starts on falling water cuts it; anywhere else it scrolls.
function touch(e: TouchEvent) {
  const box = canvas.value!.getBoundingClientRect();
  const { clientX, clientY } = e.touches[0];
  const x = (clientX - box.left) / scale;
  const y = (clientY - box.top) / scale;
  if (e.touches.length === 1 && !still && scene.value?.onFall(x, y))
    e.preventDefault();
}

onMounted(() => {
  canvas.value!.addEventListener("touchstart", touch, { passive: false });
  night = target();
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const onMotion = () => {
    still = motion.matches;
    placePerson();
    run();
  };
  onMotion();
  build();
  hint();
  const resize = new ResizeObserver(build);
  resize.observe(canvas.value!);
  const seen = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    run();
  });
  seen.observe(canvas.value!);
  motion.addEventListener("change", onMotion);
  document.addEventListener("visibilitychange", run);
  cleanup.push(
    () => resize.disconnect(),
    () => seen.disconnect(),
    () => motion.removeEventListener("change", onMotion),
    () => document.removeEventListener("visibilitychange", run),
    () => cancelAnimationFrame(raf)
  );
});
watch(
  () => colorMode.value,
  () => {
    if (!still) return;
    night = target();
    scene.value?.frame(3, night);
  }
);
onBeforeUnmount(() => cleanup.forEach((f) => f()));
</script>

<style scoped>
.hero {
  position: relative;
  height: clamp(36rem, 92svh, 60rem);
  overflow: hidden;
  background: linear-gradient(var(--sky) 70%, transparent);
}
canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  image-rendering: pixelated;
  touch-action: pan-y;
}
.person {
  position: absolute;
}
.person span {
  position: absolute;
  bottom: 100%;
  left: 50%;
  padding: 0.125rem 0.625rem;
  background: var(--page);
  color: var(--ink);
  font-size: 1rem;
  font-weight: 600;
  white-space: nowrap;
  transform: translateX(-50%);
  opacity: 0;
}
.person:hover span,
.person:focus-visible span,
.hinting span {
  opacity: 1;
}
.words {
  position: relative;
  padding-top: clamp(5rem, 13svh, 10rem);
  pointer-events: none;
}
.words a {
  pointer-events: auto;
}
h1 {
  max-width: 5.2em;
  font-size: clamp(4rem, 8.4vw, 8rem);
  line-height: 0.8;
}
p {
  max-width: 29rem;
  margin-top: 1.5rem;
  font-size: 1.1875rem;
  line-height: 1.45;
  text-wrap: pretty;
}
.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  margin: 1.25rem -4px 0;
}
/* On short screens the bubble goes beside them, clear of the buttons. */
@media (max-height: 600px) {
  .person span {
    bottom: auto;
    left: 100%;
    transform: none;
  }
}
/* Upright tablets have room for a bigger name above the falls. */
@media (min-width: 701px) and (max-width: 1100px) and (orientation: portrait) {
  h1 {
    font-size: 15vw;
  }
  p {
    max-width: 34rem;
    font-size: 1.375rem;
  }
}
/* Upright phones: the name fills the width, and the scene fills the screen
   down to the dock. */
@media (max-width: 700px) and (orientation: portrait) {
  .hero {
    height: clamp(33rem, 100svh - var(--dock) + 1rem, 60rem);
  }
  .words {
    padding-top: clamp(3.75rem, 11svh, 7rem);
  }
  h1 {
    font-size: min(22vw, 11.5svh, 8rem);
  }
  p {
    margin-top: 1rem;
    font-size: clamp(1.0625rem, 4.8vw, 1.25rem);
    line-height: 1.4;
  }
  .actions {
    flex-wrap: nowrap;
    margin-top: 1rem;
  }
  .actions .btn {
    padding-inline: clamp(0.625rem, 3.6vw, 1rem);
    white-space: nowrap;
  }
}
/* Phones on their side: one line for the name, with the text on the left and
   the falls on the right. */
@media (max-height: 500px) and (orientation: landscape) {
  .hero {
    height: max(20rem, 100svh);
  }
  .words {
    padding-top: 3.25rem;
  }
  h1 {
    max-width: none;
    font-size: min(3.5rem, 6vw);
  }
  p {
    max-width: 46vw;
    margin-top: 0.75rem;
    font-size: clamp(0.9375rem, 1.9vw, 1rem);
    line-height: 1.3;
  }
  .actions {
    margin-top: 0.75rem;
  }
}
/* Too narrow for two halves, as when a page is zoomed far in: stack instead. */
@media (max-width: 500px) and (max-height: 500px) and (orientation: landscape) {
  .hero {
    height: 33rem;
  }
  h1 {
    font-size: 11vw;
  }
  p {
    max-width: none;
  }
}
</style>
