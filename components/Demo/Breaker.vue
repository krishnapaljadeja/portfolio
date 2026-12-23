<template>
  <div class="demo">
    <div class="controls">
      <button type="button" class="btn btn-main" @click="ask">
        Ask a question
      </button>
      <button type="button" class="btn" @click="toggle">
        {{ up ? "Take Gemini offline" : "Bring Gemini back" }}
      </button>
    </div>

    <div class="wires">
      <div class="provider" :class="{ hit: lit === 'primary' }">
        <strong>Gemini</strong>
        <span :class="up ? 'muted' : 'bad'">{{
          up ? "Online" : "Offline"
        }}</span>
      </div>
      <div class="gate" :class="breaker.state">
        <i class="arm" aria-hidden="true"></i>
        <span>{{ label }}</span>
      </div>
      <div class="provider" :class="{ hit: lit === 'fallback' }">
        <strong>Ollama</strong>
        <span class="muted">Local fallback</span>
      </div>
      <div class="gate direct"><span class="muted">Always connected</span></div>
    </div>

    <div class="cool"><i :style="{ width: `${cooling * 100}%` }"></i></div>
    <p class="says" aria-live="polite">{{ message }}</p>
    <p class="muted note">
      A simplified model: {{ opts.threshold }} failures open the breaker for
      {{ opts.cooldown / 1000 }} seconds. The project makes both configurable.
    </p>
  </div>
</template>

<script setup lang="ts">
import { newBreaker, request, tick } from "~/lib/breaker";

const opts = { threshold: 3, cooldown: 6000 };
const up = ref(true);
const breaker = ref(newBreaker());
const lit = ref<"primary" | "fallback" | "">("");
const cooling = ref(0);
const message = ref(
  "Questions go to Gemini first. Take it offline, then ask a few questions to trip the breaker."
);
let timer: ReturnType<typeof setInterval> | undefined;
let glow: ReturnType<typeof setTimeout> | undefined;

const label = computed(() => {
  const { state, failures } = breaker.value;
  if (state === "open") return "Breaker open";
  if (state === "half-open") return "Ready to test";
  return failures
    ? `${failures} of ${opts.threshold} failures`
    : "Breaker closed";
});

function ask() {
  const before = tick(breaker.value, Date.now(), opts.cooldown).state;
  const r = request(breaker.value, up.value, Date.now(), opts);
  breaker.value = r.breaker;
  lit.value = r.answeredBy;
  clearTimeout(glow);
  glow = setTimeout(() => (lit.value = ""), 900);

  if (r.answeredBy === "primary")
    message.value =
      before === "half-open"
        ? "The test question reached Gemini, so the breaker closed again."
        : "Gemini answered.";
  else if (!r.triedPrimary)
    message.value =
      "Ollama answered straight away. While the breaker is open, nobody waits for Gemini to fail.";
  else if (r.breaker.state === "open")
    message.value =
      before === "half-open"
        ? "Gemini is still down, so the breaker opened again. Ollama answered."
        : "That was the third failure in a row. The breaker opened, and Ollama answered.";
  else message.value = "Gemini failed, so Ollama answered instead.";

  if (r.breaker.state === "open") timer ??= setInterval(cool, 80);
}
function toggle() {
  up.value = !up.value;
  const { state } = breaker.value;
  if (!up.value)
    message.value =
      state === "closed"
        ? "Gemini is offline, but the breaker doesn’t know yet. Ask a question to find out."
        : "Gemini is offline again.";
  else
    message.value =
      state === "open"
        ? "Gemini is back, but the breaker waits out its cooldown before trying it."
        : state === "half-open"
          ? "Gemini is back. The next question will test it and close the breaker."
          : "Gemini is back, and the next question will go to it.";
}
function cool() {
  const now = Date.now();
  breaker.value = tick(breaker.value, now, opts.cooldown);
  if (breaker.value.state === "open") {
    cooling.value = 1 - (now - breaker.value.openedAt) / opts.cooldown;
    return;
  }
  cooling.value = 0;
  clearInterval(timer);
  timer = undefined;
  if (breaker.value.state === "half-open")
    message.value =
      "Cooldown over. The next question tests whether Gemini is back.";
}
onUnmounted(() => {
  clearInterval(timer);
  clearTimeout(glow);
});
</script>

<style scoped>
.wires {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 0.75rem 0;
  margin-top: 1.5rem;
}
.provider {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0 0.75rem;
  padding: 0.875rem 1rem;
  background: var(--page);
  border: 2px solid var(--line);
  order: 2;
}
.wires {
  grid-template-columns: 11.5rem 1fr;
}
.gate {
  position: relative;
  display: flex;
  align-items: flex-end;
  padding-bottom: 0.125rem;
  font-size: 0.9375rem;
}
.gate:nth-of-type(2) {
  order: 1;
}
.provider:nth-of-type(3) {
  order: 4;
}
.gate.direct {
  order: 3;
}
/* The wire: two fixed ends, with an arm that lifts when the breaker opens. */
.gate::before,
.gate::after,
.arm {
  content: "";
  position: absolute;
  top: 1.25rem;
  height: 4px;
  background: var(--water);
}
.gate::before {
  left: 0;
  width: 30%;
}
.gate::after {
  right: 0;
  width: 30%;
}
.arm {
  left: 30%;
  width: 40%;
  transform-origin: left;
  transition: transform 0.18s;
}
.open .arm {
  transform: rotate(-28deg);
  background: var(--red);
}
.half-open .arm {
  transform: rotate(-10deg);
}
.gate.direct::before {
  width: 100%;
}
.gate.direct::after {
  display: none;
}
.hit {
  border-color: var(--water);
  background: var(--water);
  color: var(--page);
}
.hit span {
  color: inherit;
}
.bad {
  color: var(--red);
  font-weight: 600;
}
.cool {
  height: 8px;
  margin-top: 1.25rem;
  background: var(--line);
}
.cool i {
  display: block;
  height: 100%;
  background: var(--red);
}
@media (max-width: 480px) {
  .wires {
    grid-template-columns: 8.5rem 1fr;
  }
}
</style>
