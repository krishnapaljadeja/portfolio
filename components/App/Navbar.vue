<template>
  <header class="nav" :class="{ over: route.path === '/' }">
    <div class="wrap bar">
      <!-- The home page already opens with the name. -->
      <NuxtLink v-if="route.path !== '/'" to="/" class="name display"
        >Krishnapal Jadeja</NuxtLink
      >
      <nav aria-label="Main">
        <NuxtLink to="/projects" class="wide">Projects</NuxtLink>
        <a :href="site.resume" class="wide" target="_blank" rel="noopener"
          >Résumé</a
        >
        <AppThemeToggle />
      </nav>
    </div>
  </header>
</template>

<script setup>
const route = useRoute();
const { site } = useAppConfig();
</script>

<style scoped>
.nav {
  position: relative;
  z-index: 10;
}
.over {
  position: absolute;
  inset: 0 0 auto;
}
.bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding-block: 1rem;
}
.name {
  padding-block: 0.625rem;
  font-size: 1.625rem;
}
nav {
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: clamp(0.25rem, 2vw, 1rem);
  font-weight: 600;
}
nav > a {
  padding: 0.625rem 0.5rem;
}
nav > a:hover,
nav > a:active,
nav > a[aria-current="page"] {
  text-decoration: underline;
  text-decoration-color: var(--red);
  text-decoration-thickness: 3px;
  text-underline-offset: 6px;
}
/* AppDock carries these links on upright phones. */
@media (max-width: 700px) and (orientation: portrait) {
  .bar {
    padding-block: 0.5rem;
  }
  .wide {
    display: none;
  }
}
@media (max-width: 480px) and (orientation: landscape) {
  .bar {
    gap: 0.5rem;
  }
  .name {
    max-width: 5rem;
    font-size: 1.25rem;
    line-height: 0.85;
  }
  nav > a {
    padding-inline: 0.25rem;
    font-size: 0.9375rem;
  }
}
</style>
