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
    <div class="wrap words">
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
      :style="person"
      aria-label="Send the character for a swim"
      @pointerenter="scene?.notice(true)"
      @pointerleave="scene?.notice(false)"
      @focus="scene?.notice(true)"
      @blur="scene?.notice(false)"
      @click="swim"
    >
      <span v-if="!swimming" aria-hidden="true">Hi! Click me</span>
    </button>
  </section>
</template>

<script setup lang="ts">
import { SWIM_TIME } from "~/lib/character";
import { createScene, type Scene } from "~/lib/scene";

const { site } = useAppConfig();
const colorMode = useColorMode();
const canvas = ref<HTMLCanvasElement>();
const scene = shallowRef<Scene>();

// The character is drawn on the canvas; this places a real button over it.
const person = ref<Record<string, string>>();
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
  const { width, height } = el.getBoundingClientRect();
  if (!width || !height) return;
  scale = width < 700 ? 3 : Math.max(4, Math.round(width / 380));
  const W = Math.ceil(width / scale);
  const H = Math.ceil(height / scale);
  if (size === `${W}x${H}`) return;
  size = `${W}x${H}`;
  scene.value = createScene(el, W, H);
  scene.value.frame(still ? 3 : performance.now() / 1000, night);
  placePerson();
}
const swimming = ref(false);
function swim() {
  if (swimming.value) return;
  swimming.value = true;
  scene.value?.swim();
  setTimeout(() => (swimming.value = false), SWIM_TIME * 1000);
}
function placePerson() {
  const box = scene.value?.person;
  person.value =
    box && !still
      ? {
          left: `${box.x * scale}px`,
          top: `${box.y * scale}px`,
          width: `${box.w * scale}px`,
          height: `${box.h * scale}px`,
        }
      : undefined;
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
  background: linear-gradient(var(--sky) 70%, var(--page));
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
.person:focus-visible span {
  opacity: 1;
}
@media (hover: none) {
  .person span {
    display: none;
  }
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
</style>
