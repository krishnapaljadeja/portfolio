<template>
  <header class="nav" :class="{ over: route.path === '/' }">
    <div class="wrap bar">
      <!-- The home page already opens with the name. -->
      <NuxtLink v-if="route.path !== '/'" to="/" class="name display"
        >Krishnapal Jadeja</NuxtLink
      >
      <nav aria-label="Main">
        <NuxtLink to="/projects">Projects</NuxtLink>
        <a :href="site.resume" target="_blank" rel="noopener">Résumé</a>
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
nav > a[aria-current="page"] {
  text-decoration: underline;
  text-decoration-color: var(--red);
  text-decoration-thickness: 3px;
  text-underline-offset: 6px;
}
@media (max-width: 480px) {
  .name {
    font-size: 1.375rem;
    max-width: 6rem;
    line-height: 0.85;
  }
}
</style>
