<template>
  <div class="world">
    <AppForest />
    <a href="#main" class="skip btn">Skip to content</a>
    <AppNavbar />
    <main id="main" tabindex="-1" class="wrap lost">
      <h1 class="display">
        {{
          error.statusCode === 404
            ? "This page doesn’t exist"
            : "This page didn’t load"
        }}
      </h1>
      <p v-if="error.statusCode === 404">
        The address may have changed. All of my projects are listed on the
        projects page.
      </p>
      <p v-else>Reload the page to try again, or start from the home page.</p>
      <p class="go">
        <button
          type="button"
          class="btn btn-main"
          @click="clearError({ redirect: '/projects' })"
        >
          See projects
        </button>
        <button
          type="button"
          class="btn"
          @click="clearError({ redirect: '/' })"
        >
          Go to the home page
        </button>
      </p>
    </main>
    <AppFooter />
    <AppDock />
  </div>
</template>

<script setup>
const { error } = defineProps({ error: { type: Object, required: true } });
useHead({
  title: `${
    error.statusCode === 404 ? "Page not found" : "Error"
  } | Krishnapal Jadeja`,
});
</script>

<style scoped>
.lost {
  padding-block: 5rem;
}
h1 {
  font-size: clamp(3.5rem, 9vw, 7rem);
}
.lost p {
  max-width: 32rem;
  margin-top: 1.5rem;
}
.go {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
}
</style>
