<template>
  <main id="main" tabindex="-1" class="wrap page">
    <p><NuxtLink class="link" to="/projects">All projects</NuxtLink></p>
    <h1 class="display">{{ project.name }}</h1>
    <p class="sum">{{ project.summary }}.</p>
    <div v-if="project.url || project.github" class="actions">
      <a
        v-if="project.url"
        class="btn btn-main"
        :href="project.url"
        target="_blank"
        rel="noopener"
        >Open the app</a
      >
      <a
        v-if="project.github"
        class="btn"
        :href="project.github"
        target="_blank"
        rel="noopener"
        >View the code</a
      >
    </div>

    <a
      v-if="project.shot"
      class="shot"
      :href="project.url"
      target="_blank"
      rel="noopener"
    >
      <img
        :src="project.shot"
        :alt="`The ${project.name} home page`"
        width="1280"
        height="800"
      />
    </a>

    <div class="body">
      <div>
        <p class="lead">{{ project.description }}</p>
        <h2 class="h3">What it does</h2>
        <ul class="features">
          <li v-for="f in project.features" :key="f">{{ f }}</li>
        </ul>
      </div>
      <aside class="slab">
        <h2 class="h3">Status</h2>
        <p>{{ project.status }}</p>
        <template v-if="project.team || project.teamNote">
          <h2 class="h3">Team</h2>
          <p>
            {{ project.teamNote }}
            <template v-if="project.team">
              With
              <template v-for="(t, i) in project.team" :key="t"
                ><template v-if="i">{{
                  i === project.team.length - 1 ? " and " : ", "
                }}</template
                ><a
                  class="link"
                  :href="`https://github.com/${t}`"
                  target="_blank"
                  rel="noopener"
                  >{{ t }}</a
                ></template
              >
            </template>
          </p>
        </template>
        <template v-if="project.codePrivate">
          <h2 class="h3">Code</h2>
          <p>In a private repository</p>
        </template>
        <h2 class="h3">Built with</h2>
        <ul>
          <li v-for="t in project.techStack" :key="t">{{ t }}</li>
        </ul>
      </aside>
    </div>

    <section v-if="project.demo" class="try" data-ridge>
      <h2 class="h2">
        {{
          project.demo === "sandbox"
            ? "Try to break it"
            : "Trip the circuit breaker"
        }}
      </h2>
      <DemoSandbox v-if="project.demo === 'sandbox'" />
      <DemoBreaker v-else />
    </section>

    <nav class="next" aria-label="More projects">
      <NuxtLink v-if="next" :to="`/projects/${next.slug}`">
        <span class="muted">Next project</span>
        <span class="h2">{{ next.name }}</span>
      </NuxtLink>
    </nav>
  </main>
</template>

<script setup>
const route = useRoute();
const slug = String(route.params.slug);
const { data } = await useAsyncData(`project-${slug}`, async () => {
  const all = await queryContent("/projects")
    .sort({ order: 1, $numeric: true })
    .find();
  const i = all.findIndex((p) => p.slug === slug);
  if (i < 0) return null;
  const { name, slug: s } = all[(i + 1) % all.length];
  return { project: all[i], next: { name, slug: s } };
});
if (!data.value)
  throw createError({
    statusCode: 404,
    statusMessage: "Project not found",
    fatal: true,
  });

const { project, next } = data.value;
useSeoMeta({
  title: project.name,
  description: `${project.summary}. A project by Krishnapal Jadeja.`,
  ogTitle: project.name,
  ogDescription: project.summary,
});
</script>

<style scoped>
.page {
  padding-top: 3rem;
}
h1 {
  margin-top: 1.5rem;
  font-size: clamp(3.5rem, 9vw, 7rem);
  line-height: 0.85;
}
.sum {
  max-width: 36rem;
  margin-top: 1.25rem;
  font-size: 1.375rem;
  line-height: 1.4;
}
.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  margin: 1.5rem -4px 0;
}
.shot {
  display: block;
  margin-top: 3rem;
  border: var(--px) solid var(--line);
}
.shot img {
  width: 100%;
  height: auto;
}
.body {
  display: grid;
  grid-template-columns: 8fr 3fr;
  gap: 3rem clamp(2rem, 8vw, 7rem);
  margin-top: 3.5rem;
}
.lead {
  max-width: 42rem;
  margin-bottom: 2.5rem;
}
.features {
  max-width: 42rem;
  margin-top: 0.75rem;
  padding-left: 1.125rem;
  list-style: square;
}
.features li + li {
  margin-top: 0.375rem;
}
.features li::marker {
  color: var(--red);
}
aside p {
  margin-bottom: 1.75rem;
}
.try {
  margin-top: var(--between);
}
.try .h2 {
  margin-bottom: 1.5rem;
}
.next {
  margin-top: 6rem;
  border-top: 2px solid var(--line);
}
.next a {
  display: grid;
  gap: 0.25rem;
  padding-top: 1.5rem;
}
.next a:hover .h2,
.next a:active .h2 {
  color: var(--red);
}
@media (max-width: 760px) {
  .page {
    padding-top: 1rem;
  }
  h1 {
    margin-top: 0.75rem;
  }
  .sum {
    font-size: 1.25rem;
  }
  .shot {
    margin-top: 2rem;
  }
  .body {
    grid-template-columns: 1fr;
    gap: 2.5rem;
    margin-top: 2.5rem;
  }
  aside ul {
    columns: 2;
  }
  aside .h3 {
    margin-bottom: 0.25rem;
  }
  .features li + li {
    margin-top: 0.75rem;
  }
  .next {
    margin-top: 4rem;
  }
}
</style>
