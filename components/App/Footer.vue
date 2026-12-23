<template>
  <footer id="contact" class="foot">
    <div class="wrap">
      <h2 class="h2">Get in touch</h2>
      <p class="mail">
        <a :href="`mailto:${site.email}`" class="link">{{ site.email }}</a>
        <button type="button" class="btn" @click="copy">
          {{ copied ? "Copied" : "Copy email" }}
        </button>
        <span class="sr-only" aria-live="polite">{{
          copied ? "Email address copied" : ""
        }}</span>
      </p>
      <ul>
        <li>
          <a class="link" :href="site.linkedin" target="_blank" rel="noopener"
            >LinkedIn</a
          >
        </li>
        <li>
          <a class="link" :href="site.github" target="_blank" rel="noopener"
            >GitHub</a
          >
        </li>
        <li>
          <a class="link" :href="site.resume" target="_blank" rel="noopener"
            >Résumé (PDF)</a
          >
        </li>
        <li>
          <a class="link" :href="`tel:${site.phone.replace(/\s/g, '')}`">{{
            site.phone
          }}</a>
        </li>
      </ul>
      <p class="muted small">© 2026 Krishnapal Jadeja</p>
    </div>
  </footer>
</template>

<script setup>
const { site } = useAppConfig();
const copied = ref(false);
let timer;
async function copy() {
  try {
    await navigator.clipboard.writeText(site.email);
    copied.value = true;
    clearTimeout(timer);
    timer = setTimeout(() => (copied.value = false), 2500);
  } catch {
    // No clipboard permission: open the mail app instead.
    window.location.href = `mailto:${site.email}`;
  }
}
onUnmounted(() => clearTimeout(timer));
</script>

<style scoped>
.foot {
  margin-top: 7rem;
  padding-block: 4rem 2rem;
  background: var(--panel);
}
.mail {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 1rem 1.5rem;
  margin-block: 1.5rem;
  font-size: clamp(1.25rem, 3.4vw, 1.75rem);
  font-weight: 600;
}
.mail .btn {
  font-size: 1.0625rem;
}
ul {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem 2rem;
}
.small {
  margin-top: 4rem;
  font-size: 0.9375rem;
}
@media (max-width: 700px) {
  .foot {
    margin-top: 5rem;
    padding-top: 3rem;
  }
  .mail {
    margin-block: 0.75rem 1.5rem;
    gap: 0.5rem 1.5rem;
  }
  .mail .btn {
    margin-inline: 4px;
  }
  ul {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0 1rem;
  }
  li {
    padding-block: 0.625rem;
    border-top: 2px solid var(--line);
  }
  .small {
    margin-top: 2.5rem;
  }
}
@media (max-width: 700px) and (orientation: portrait) {
  .foot {
    padding-bottom: calc(
      2rem + var(--dock) + var(--px) + env(safe-area-inset-bottom)
    );
  }
}
</style>
