<template>
  <main id="main" tabindex="-1" class="wrap page">
    <h1 class="display">Projects</h1>
    <p class="intro">
      University platforms, hackathon builds and developer tools.
    </p>

    <div
      ref="filter"
      class="filter"
      role="group"
      aria-label="Filter by technology"
    >
      <button type="button" :aria-pressed="!stack" @click="pick('')">
        All
      </button>
      <button
        v-for="t in techs"
        :key="t"
        type="button"
        :aria-pressed="stack === t"
        @click="pick(t)"
      >
        {{ t }}
      </button>
    </div>
    <p class="muted" aria-live="polite">
      {{ shown.length }} {{ shown.length === 1 ? "project" : "projects" }}
    </p>
    <ul>
      <AppProjectCard
        v-for="p in shown"
        :key="p.slug"
        :project="p"
        :match="stack"
      />
    </ul>
  </main>
</template>

<script setup>
const description =
  "Projects by Krishnapal Jadeja: university platforms, developer tools, hackathon builds and AI products.";
useSeoMeta({
  title: "Projects",
  description,
  ogTitle: "Projects by Krishnapal Jadeja",
  ogDescription: description,
});

const { data: projects } = await useAsyncData("projects-all", () =>
  queryContent("/projects")
    .only(["slug", "name", "summary", "techStack", "order"])
    .sort({ order: 1, $numeric: true })
    .find()
);

const techs = computed(() => {
  const n = {};
  for (const p of projects.value)
    for (const t of p.techStack) n[t] = (n[t] || 0) + 1;
  // Only offer filters that narrow the list to more than one project.
  return Object.keys(n)
    .filter((t) => n[t] > 1 && n[t] < projects.value.length)
    .sort((a, b) => n[b] - n[a] || a.localeCompare(b));
});
const route = useRoute();
const router = useRouter();
// The page is prerendered without a query, so apply it only after mounting.
const mounted = ref(false);
const stack = computed(() =>
  mounted.value && techs.value.includes(route.query.stack)
    ? route.query.stack
    : ""
);
const shown = computed(() =>
  stack.value
    ? projects.value.filter((p) => p.techStack.includes(stack.value))
    : projects.value
);

function pick(t) {
  router.replace({ query: t ? { stack: t } : {} });
}
// On phones the filters are one row that slides; keep the chosen one in view.
const filter = ref();
watch(
  stack,
  () => {
    const row = filter.value;
    const on = row?.querySelector('[aria-pressed="true"]');
    if (!on || row.scrollWidth <= row.clientWidth) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    row.scrollTo({
      left: on.offsetLeft - (row.clientWidth - on.offsetWidth) / 2,
      behavior: still ? "auto" : "smooth",
    });
  },
  { flush: "post" }
);
onMounted(() => {
  // Older links looked like /projects?expand=codepie.
  const old = String(route.query.expand || "")
    .replace(/\+/g, "")
    .trim();
  if (projects.value.some((p) => p.slug === old))
    return navigateTo(`/projects/${old}`, { replace: true });
  mounted.value = true;
});
</script>

<style scoped>
.page {
  padding-top: 3rem;
}
h1 {
  font-size: clamp(4rem, 9vw, 7rem);
}
.intro {
  margin-block: 0.75rem 2.5rem;
  font-size: 1.1875rem;
}
.filter {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem;
  margin: 0 -0.75rem 1rem;
}
.filter button {
  min-height: 2.75rem;
  padding: 0.25rem 0.75rem;
  font-weight: 600;
  color: var(--muted);
}
@media (hover: hover) {
  .filter button:hover {
    color: var(--ink);
    background: var(--panel);
  }
}
.filter [aria-pressed="true"] {
  background: var(--ink);
  color: var(--page);
}
ul {
  margin-top: 0.75rem;
}
@media (max-width: 700px) {
  .page {
    padding-top: 1.5rem;
  }
  .intro {
    margin-bottom: 1.25rem;
  }
  .filter {
    position: relative;
    flex-wrap: nowrap;
    margin-inline: calc(var(--gutter) * -1);
    padding-inline: 0.5rem 3rem;
    overflow-x: auto;
    overscroll-behavior-x: contain;
    scrollbar-width: none;
    /* Fades out where there is more to slide to. */
    mask-image: linear-gradient(to left, transparent, #000 3rem);
  }
  .filter::-webkit-scrollbar {
    display: none;
  }
  .filter button {
    flex: none;
  }
}
</style>
