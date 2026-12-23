<template>
  <section class="wrap" data-ridge aria-labelledby="more">
    <h2 id="more" class="h2">More projects</h2>
    <ul>
      <AppProjectCard v-for="p in rest" :key="p.slug" :project="p" />
    </ul>
    <NuxtLink class="btn" to="/projects"
      >See all {{ projects.length }} projects</NuxtLink
    >
  </section>
</template>

<script setup>
// Shares its key and query with FeaturedProjects, so the data is fetched once.
const { data: projects } = await useAsyncData("projects-home", () =>
  queryContent("/projects")
    .only(["slug", "name", "summary", "techStack", "demo", "url", "order"])
    .sort({ order: 1, $numeric: true })
    .find()
);
const rest = computed(() => projects.value.filter((p) => !p.demo).slice(0, 4));
</script>

<style scoped>
ul {
  margin-block: 2rem;
}
</style>
