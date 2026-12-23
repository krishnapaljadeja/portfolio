<template>
  <section class="wrap" data-ridge aria-labelledby="work">
    <h2 id="work" class="h2">Selected projects</h2>

    <article v-for="p in featured" :key="p.slug" class="feature slab">
      <div>
        <h3 class="display title">
          <NuxtLink :to="`/projects/${p.slug}`">{{ p.name }}</NuxtLink>
        </h3>
        <p class="lead">{{ copy[p.slug].what }}</p>
        <p class="muted">{{ copy[p.slug].try }}</p>
        <p class="more">
          <NuxtLink class="link" :to="`/projects/${p.slug}`"
            >More about {{ p.name }}</NuxtLink
          >
          <a
            v-if="p.url"
            class="link"
            :href="p.url"
            target="_blank"
            rel="noopener"
            >Open the app</a
          >
        </p>
      </div>
      <DemoSandbox v-if="p.demo === 'sandbox'" />
      <DemoBreaker v-else />
    </article>
  </section>
</template>

<script setup>
const { data: projects } = await useAsyncData("projects-home", () =>
  queryContent("/projects")
    .only(["slug", "name", "summary", "techStack", "demo", "url", "order"])
    .sort({ order: 1, $numeric: true })
    .find()
);
const featured = computed(() => projects.value.filter((p) => p.demo));

const copy = {
  codepie: {
    what: "CHARUSAT runs its database, algorithms and competitive programming assessments on CodePie. It has hosted contests with over 500 participants and runs more than 6,000 code executions an hour.",
    try: "Students submit code in C, C++, Python, Java, SQL and more, and any of it could do damage. So every submission runs in its own sandbox. Try to break it.",
  },
  "git-history-storyteller": {
    what: "Give it a GitHub repository and it writes the project’s story, profiles the contributors, and answers questions about the history.",
    try: "It depends on an AI provider that can go down. A circuit breaker moves questions to a local model when that happens. Try it here.",
  },
};
</script>

<style scoped>
.feature {
  display: grid;
  grid-template-columns: 5fr 7fr;
  align-items: center;
  gap: 2rem clamp(2rem, 6vw, 5rem);
  margin-top: 3.5rem;
}
.title {
  font-size: clamp(2.75rem, 5vw, 4rem);
}
@media (hover: hover) {
  .title a:hover {
    color: var(--red);
  }
}
.title a {
  padding-block: 0.25rem;
}
.lead {
  margin-block: 1rem;
  font-size: 1.1875rem;
}
.more {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem 1.5rem;
  margin-top: 1.25rem;
  font-weight: 600;
}
@media (max-width: 900px) {
  .feature {
    grid-template-columns: minmax(0, 1fr);
  }
}
@media (max-width: 760px) {
  .feature {
    gap: 1.5rem;
    margin-top: 1.5rem;
  }
  .feature + .feature {
    margin-top: 2rem;
  }
  .lead {
    margin-block: 0.75rem;
    font-size: 1.0625rem;
  }
  /* Already on a panel, so the demo needs only a line above it. */
  .feature > .demo {
    padding: 1.75rem 0 0;
    border-width: 2px 0 0;
    background: none;
  }
  /* Smaller than the section heading above it. */
  .title {
    font-size: 2.375rem;
  }
  .more {
    gap: 0 1.5rem;
    margin-top: 0.5rem;
  }
}
</style>
