<template>
  <NuxtLoadingIndicator color="#a3202e" />
  <a href="#main" class="skip btn">Skip to content</a>
  <p class="sr-only" aria-live="polite">{{ announced }}</p>
  <div id="smooth-wrapper">
    <div id="smooth-content" class="world">
      <AppForest />
      <AppNavbar />
      <NuxtPage />
      <AppFooter />
    </div>
  </div>
  <AppDock />
  <Analytics />
</template>

<script setup>
import { Analytics } from "@vercel/analytics/nuxt";

const colorMode = useColorMode();
if (!colorMode.preference || colorMode.preference === "system") {
  colorMode.preference = "dark";
}

// Match the browser's own bar to day or night.
useHead({
  meta: [
    {
      name: "theme-color",
      content: () => (colorMode.value === "light" ? "#cbe3d8" : "#0c1c26"),
    },
  ],
});

const route = useRoute();

// Client-side navigation is silent by default: move focus and say where we are.
const announced = ref("");
let path = route.path;
useNuxtApp().hook("page:finish", async () => {
  if (import.meta.server || route.path === path) return;
  path = route.path;
  await nextTick();
  document.getElementById("main")?.focus({ preventScroll: true });
  setTimeout(() => (announced.value = document.title), 100);
});
const { url } = useAppConfig().site;
useHead({
  titleTemplate: (t) =>
    t ? `${t} | Krishnapal Jadeja` : "Krishnapal Jadeja, full-stack developer",
  link: [{ rel: "canonical", href: () => url + route.path.replace(/\/$/, "") }],
});
useSeoMeta({
  ogUrl: () => url + route.path.replace(/\/$/, ""),
  ogType: "website",
  ogSiteName: "Krishnapal Jadeja",
  ogImage: `${url}/og.png`,
  ogImageWidth: 1200,
  ogImageHeight: 630,
  ogImageAlt: "A pixel-art waterfall with the name Jadeja Krishnapal",
  twitterCard: "summary_large_image",
});
</script>
