<template>
  <nav class="dock" aria-label="Quick links">
    <NuxtLink to="/" @click="top('/')">
      <svg viewBox="0 0 11 11" aria-hidden="true">
        <path :d="iconPath('home')" />
      </svg>
      Home
    </NuxtLink>
    <NuxtLink
      to="/projects"
      :class="{ here: route.path.startsWith('/projects') }"
      @click="top('/projects')"
    >
      <svg viewBox="0 0 11 11" aria-hidden="true">
        <path :d="iconPath('projects')" />
      </svg>
      Projects
    </NuxtLink>
    <a :href="site.resume" target="_blank" rel="noopener">
      <svg viewBox="0 0 11 11" aria-hidden="true">
        <path :d="iconPath('resume')" />
      </svg>
      Résumé
    </a>
    <a href="#contact">
      <svg viewBox="0 0 11 11" aria-hidden="true">
        <path :d="iconPath('contact')" />
      </svg>
      Contact
    </a>
  </nav>
</template>

<script setup>
import { iconPath } from "~/lib/icons";

const route = useRoute();
const { site } = useAppConfig();
// The router ignores a link to the page you are on, so go back up instead.
function top(path) {
  if (route.path.replace(/(.)\/$/, "$1") === path) window.scrollTo({ top: 0 });
}
</script>

<style scoped>
.dock {
  display: none;
}
/* Phones held upright: the main links sit where a thumb can reach them. */
@media (max-width: 700px) and (orientation: portrait) {
  .dock {
    position: fixed;
    inset: auto 0 0;
    z-index: 20;
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    padding-bottom: env(safe-area-inset-bottom);
    background: var(--page);
    border-top: var(--px) solid var(--line);
  }
}
.dock a {
  display: grid;
  justify-items: center;
  align-content: center;
  gap: 0.25rem;
  height: var(--dock);
  color: var(--muted);
  font-size: 0.875rem;
  font-weight: 600;
  line-height: 1;
}
.dock svg {
  width: 22px;
  height: 22px;
  fill: currentColor;
  shape-rendering: crispEdges;
}
.dock a.router-link-exact-active,
.dock .here {
  color: var(--ink);
}
.dock a.router-link-exact-active svg,
.dock .here svg {
  fill: var(--red);
}
.dock a:active {
  background: var(--panel);
  color: var(--ink);
}
@media print {
  .dock {
    display: none;
  }
}
</style>
