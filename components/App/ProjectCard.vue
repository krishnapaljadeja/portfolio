<template>
  <li class="row">
    <NuxtLink class="slab" :to="`/projects/${project.slug}`">
      <span class="h3 name">{{ project.name }}</span>
      <span class="sum">{{ project.summary }}</span>
      <span class="muted stack">{{ stack }}</span>
    </NuxtLink>
  </li>
</template>

<script setup>
const props = defineProps({
  project: { type: Object, required: true },
  /** The technology being filtered by, always shown first. */
  match: { type: String, default: "" },
});

// Most projects share these four, so lead with what sets each one apart.
const common = ["PostgreSQL", "Express.js", "React.js", "Node.js"];
const rank = (t) => (t === props.match ? 0 : common.includes(t) ? 2 : 1);
const stack = computed(() =>
  [...props.project.techStack]
    .sort((a, b) => rank(a) - rank(b))
    .slice(0, 3)
    .join(", ")
);
</script>

<style scoped>
.row {
  border-top: 2px solid var(--line);
}
.row:last-child {
  border-bottom: 2px solid var(--line);
}
a {
  display: grid;
  grid-template-columns: 4fr 5fr 4fr;
  align-items: baseline;
  gap: 0.25rem 2rem;
  padding-block: 1.125rem;
}
@media (hover: hover) {
  a:hover .name {
    color: var(--red);
  }
}
@media (hover: hover) and (min-width: 761px) {
  a:hover {
    background: var(--panel);
    box-shadow:
      -1rem 0 var(--panel),
      1rem 0 var(--panel);
  }
}
.stack {
  font-size: 0.9375rem;
}
@media (max-width: 760px) {
  .row,
  .row:last-child {
    border: 0;
  }
  .row + .row {
    margin-top: 1.25rem;
  }
  a {
    grid-template-columns: 1fr;
    gap: 0.5rem;
  }
  a:active {
    transform: translateY(var(--px));
  }
  /* The whole panel is a link, so its name is marked like one. */
  .name {
    justify-self: start;
    text-decoration: underline;
    text-decoration-color: var(--red);
    text-decoration-thickness: 2px;
    text-underline-offset: 5px;
  }
  .stack {
    color: var(--water);
    font-weight: 600;
  }
}
</style>
