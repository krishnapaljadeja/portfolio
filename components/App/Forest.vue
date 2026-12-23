<template>
  <div ref="box" class="forest" aria-hidden="true">
    <canvas ref="canvas"></canvas>
  </div>
</template>

<script setup lang="ts">
import { paintForest } from "~/lib/forest";
import { pixelScale } from "~/lib/pixels";

const box = ref<HTMLElement>();
const canvas = ref<HTMLCanvasElement>();
const colorMode = useColorMode();
let drawn = "";
let timer: ReturnType<typeof setTimeout> | undefined;

function paint() {
  if (!box.value || !canvas.value) return;
  const { width, height, top } = box.value.getBoundingClientRect();
  const scale = pixelScale(width, window.innerHeight);
  const hero = box.value.parentElement!.querySelector(".hero");
  const margin = Math.max(20, (width - 1120) / 2) / scale;
  const layout = {
    w: Math.ceil(width / scale),
    h: Math.ceil(height / scale),
    // The same gutter and column width as .wrap.
    margin,
    // The waterfall scene covers everything above this.
    top: hero
      ? Math.round((hero.getBoundingClientRect().bottom - top) / scale)
      : 0,
    ridges: [...box.value.parentElement!.querySelectorAll("[data-ridge]")].map(
      (e) =>
        Math.round((e.getBoundingClientRect().top - top) / scale) -
        // Panels start right under a heading, so on phones the mist stops above it.
        (width <= 760 ? 16 : 9)
    ),
  };
  const night = colorMode.value === "dark";
  // Nothing moved, so the picture still fits.
  const now = JSON.stringify([layout, night]);
  if (now === drawn) return;
  drawn = now;
  canvas.value.style.width = `${layout.w * scale}px`;
  paintForest(canvas.value, layout, night);
}
const later = () => {
  clearTimeout(timer);
  timer = setTimeout(paint, 120);
};

let resize: ResizeObserver | undefined;
onMounted(() => {
  paint();
  resize = new ResizeObserver(later);
  resize.observe(box.value!);
});
watch(() => colorMode.value, paint);
const unhook = useNuxtApp().hook("page:finish", later);
onBeforeUnmount(() => {
  unhook();
  resize?.disconnect();
  clearTimeout(timer);
});
</script>

<style scoped>
/* Lies behind the content of its parent, which must be the .world. */
.forest {
  position: absolute;
  inset: 0;
  z-index: -1;
  overflow: hidden;
  pointer-events: none;
}
canvas {
  display: block;
  max-width: none;
  height: auto;
  image-rendering: pixelated;
}
@media print {
  .forest {
    display: none;
  }
}
</style>
