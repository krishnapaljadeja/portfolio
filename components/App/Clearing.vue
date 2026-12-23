<template>
  <div class="clearing">
    <canvas ref="canvas" aria-hidden="true"></canvas>
    <button
      v-if="chest"
      type="button"
      class="chest"
      :style="chest"
      :aria-label="open ? 'Close the chest' : 'Open the chest'"
      :aria-expanded="open"
      aria-controls="treasure"
      @click="toggle"
    ></button>
    <!-- The counter has to load on every visit to count it, so it is always
         here and only hidden. -->
    <div id="treasure" class="treasure" :class="{ open }" :style="hang">
      <template v-if="!missing">
        <p>You are traveller number</p>
        <a
          href="https://www.hitwebcounter.com/"
          target="_blank"
          rel="noopener"
          title="Web Counter"
          ><img
            ref="counter"
            src="https://www.hitwebcounter.com/counter/counter.php?page=21533100&amp;style=0024&amp;nbdigits=5&amp;type=page"
            alt="Web Counter"
            decoding="async"
            fetchpriority="low"
            @error="missing = true"
        /></a>
      </template>
      <p v-else>Only gold in here today.</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { pixelScale } from "~/lib/pixels";
import { createClearing, type Clearing } from "~/lib/clearing";

const canvas = ref<HTMLCanvasElement>();
const counter = ref<HTMLImageElement>();
const chest = ref<Record<string, string>>();
const hang = ref<Record<string, string>>();
const open = ref(false);
const missing = ref(false);
let ground: Clearing | undefined;

const { redraw } = usePixelLoop(canvas, {
  build(width, height) {
    const scale = pixelScale(width, window.innerHeight);
    const W = Math.ceil(width / scale);
    ground = createClearing(
      canvas.value!,
      W,
      Math.ceil(height / scale),
      Math.round(W * 0.7)
    );
    ground.open(open.value);
    const { x, y, w, h } = ground.chest;
    chest.value = {
      left: `${(x - 1) * scale}px`,
      top: `${(y - 3) * scale}px`,
      width: `${(w + 2) * scale}px`,
      height: `${(h + 4) * scale}px`,
    };
    // Centred over the chest, but never past the edge of a narrow screen.
    const middle = Math.min((x + w / 2) * scale, width - 128);
    hang.value = {
      left: `${middle}px`,
      bottom: `${height - (y - 8) * scale}px`,
    };
  },
  frame: (time, night) => ground?.frame(time, night),
});

function toggle() {
  open.value = !open.value;
  ground?.open(open.value);
  redraw();
}
onMounted(() => {
  // A blocked image can fail before this script is running to hear about it.
  const img = counter.value;
  if (img?.complete && !img.naturalWidth) missing.value = true;
});
</script>

<style scoped>
.clearing {
  position: relative;
  height: 11rem;
  margin-top: 1rem;
}
canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  image-rendering: pixelated;
  pointer-events: none;
}
.chest {
  position: absolute;
  touch-action: manipulation;
}
.treasure {
  position: absolute;
  z-index: 1;
  display: grid;
  justify-items: center;
  gap: 0.375rem;
  width: max-content;
  max-width: 15rem;
  padding: 0.5rem 0.875rem 0.625rem;
  background: var(--page);
  box-shadow:
    0 calc(var(--px) * -1) var(--ink),
    0 var(--px) var(--ink),
    calc(var(--px) * -1) 0 var(--ink),
    var(--px) 0 var(--ink);
  font-weight: 600;
  text-align: center;
  visibility: hidden;
  opacity: 0;
  transform: translate(-50%, 1.5rem);
  transition:
    transform 0.35s steps(6),
    opacity 0.35s steps(4),
    visibility 0.35s;
}
.treasure.open {
  visibility: visible;
  opacity: 1;
  transform: translate(-50%, 0);
}
.treasure img {
  max-width: 100%;
  height: 40px; /* Twice its own size, so its pixels stay square. */
  image-rendering: pixelated;
}
</style>
