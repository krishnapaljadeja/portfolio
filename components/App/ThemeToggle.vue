<template>
  <button
    type="button"
    class="toggle"
    :aria-label="label"
    :title="label"
    @click="toggle"
  >
    <!-- Both drawings are rendered; the html class decides which one shows. -->
    <svg class="sun" viewBox="0 0 11 11" aria-hidden="true">
      <path
        d="M5 0h1v2H5zM5 9h1v2H5zM0 5h2v1H0zM9 5h2v1H9zM1 1h1v1H1zM9 1h1v1H9zM1 9h1v1H1zM9 9h1v1H9zM4 3h3v1h1v3H7v1H4V7H3V4h1z"
      />
    </svg>
    <svg class="moon" viewBox="0 0 11 11" aria-hidden="true">
      <path d="M4 1h3v1H6v1H5v3h1v1h1v1h3v1H9v1H4V9H3V8H2V3h1V2h1z" />
    </svg>
  </button>
</template>

<script setup>
const colorMode = useColorMode();
const mounted = ref(false);
onMounted(() => (mounted.value = true));
const label = computed(() =>
  !mounted.value
    ? "Change between day and night"
    : colorMode.value === "dark"
      ? "Switch to day"
      : "Switch to night"
);
function toggle() {
  colorMode.preference = colorMode.value === "dark" ? "light" : "dark";
}
</script>

<style scoped>
.toggle {
  display: grid;
  place-items: center;
  width: 2.75rem;
  height: 2.75rem;
}
@media (hover: hover) {
  .toggle:hover {
    color: var(--red);
  }
}
svg {
  width: 22px;
  height: 22px;
  fill: currentColor;
  shape-rendering: crispEdges;
}
.moon,
.dark .sun {
  display: none;
}
.dark .moon {
  display: block;
}
</style>
