<template>
  <div class="demo">
    <div class="controls">
      <button type="button" class="btn btn-main" @click="add('query', 200)">
        Submit 200 queries
      </button>
      <button type="button" class="btn" @click="add('drop', 1)">
        Submit a DROP TABLE
      </button>
    </div>

    <div class="queue">
      <span>{{ waiting }} waiting</span>
      <span class="bar"
        ><i :style="{ width: `${Math.min(100, waiting / 4)}%` }"></i
      ></span>
    </div>

    <div
      class="slots"
      role="img"
      :aria-label="`${busy} of ${SIZE} containers running`"
    >
      <span
        v-for="(slot, i) in slots"
        :key="i"
        :class="slot && slot.kind"
        :style="slot ? { '--done': slot.age / slot.life } : undefined"
      ></span>
    </div>

    <p class="says" aria-live="polite">{{ message }}</p>
    <p class="muted note">
      A simplified model with {{ SIZE }} containers. CodePie’s own limits
      differ.
    </p>
  </div>
</template>

<script setup lang="ts">
import {
  isIdle,
  newPool,
  step,
  submit,
  type Kind,
  type Slot,
} from "~/lib/sandbox";

const SIZE = 40;
const pool = newPool(SIZE);
const slots = ref<(Slot | null)[]>(pool.slots.slice());
const waiting = ref(0);
const finished = ref(0);
const busy = computed(() => slots.value.filter(Boolean).length);
const message = ref(
  "Each query gets a container of its own, and the container is deleted once the query has run."
);
let timer: ReturnType<typeof setInterval> | undefined;

function add(kind: Kind, count: number) {
  // A destructive query goes first, so its effect is easy to see.
  if (kind === "drop") pool.queue.unshift("drop");
  else submit(pool, kind, count);
  message.value =
    kind === "drop"
      ? "DROP TABLE is next in line for a free container."
      : `${count} queries sent. Each one builds its schema inside its own container.`;
  timer ??= setInterval(advance, 90);
  advance();
}
const running = (kind: Kind) => pool.slots.some((s) => s?.kind === kind);
function advance() {
  const dropped = pool.dropped;
  const wasRunning = running("drop");
  step(pool, 90, () => 500 + Math.random() * 900);
  slots.value = pool.slots.map((s) => s && { ...s });
  waiting.value = pool.queue.length;
  finished.value = pool.finished;
  if (!wasRunning && running("drop"))
    message.value =
      "DROP TABLE is running in the red container. It can only reach the tables in there.";
  if (pool.dropped > dropped)
    message.value =
      "The dropped table went away with its container. No other submission was affected.";
  if (isIdle(pool)) {
    clearInterval(timer);
    timer = undefined;
    if (pool.dropped === dropped)
      message.value = `All ${finished.value} submissions have run, and every container has been deleted.`;
  }
}
onUnmounted(() => clearInterval(timer));
</script>

<style scoped>
.queue {
  display: grid;
  grid-template-columns: 7rem 1fr;
  align-items: center;
  margin-block: 1.25rem 0.75rem;
  font-variant-numeric: tabular-nums;
}
.bar {
  height: 8px;
  background: var(--line);
}
.bar i {
  display: block;
  height: 100%;
  background: var(--water);
}
.slots {
  display: grid;
  grid-template-columns: repeat(10, 1fr);
  gap: 6px;
}
.slots span {
  position: relative;
  aspect-ratio: 5 / 3;
  border: 2px solid var(--line);
}
.slots .query::after,
.slots .drop::after {
  content: "";
  position: absolute;
  inset: 0;
  background: var(--water);
  transform: scaleY(calc(0.2 + var(--done) * 0.8));
  transform-origin: bottom;
}
.slots .query {
  border-color: var(--water);
}
.slots .drop {
  border-color: var(--red);
}
.slots .drop::after {
  background: var(--red);
}
</style>
