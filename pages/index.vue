<template>
  <main id="main" tabindex="-1">
    <HomeIntro />
    <div class="stack">
      <HomeAbout />
      <HomeExperience />
      <HomeFeaturedProjects />
      <HomeMoreProjects />
    </div>
  </main>
</template>

<script setup>
const { site } = useAppConfig();
const description =
  "Krishnapal Jadeja is a full-stack developer in Bengaluru who builds backend systems, developer tools and AI products.";
useSeoMeta({
  description,
  ogTitle: "Krishnapal Jadeja, full-stack developer",
  ogDescription: description,
});
useHead({
  script: [
    {
      type: "application/ld+json",
      innerHTML: JSON.stringify({
        "@context": "https://schema.org",
        "@type": "Person",
        name: "Krishnapal Jadeja",
        alternateName: "Jadeja Krishnapal",
        url: site.url,
        jobTitle: "Full-stack developer",
        email: `mailto:${site.email}`,
        sameAs: [site.linkedin, site.github],
        address: {
          "@type": "PostalAddress",
          addressLocality: "Bengaluru",
          addressCountry: "IN",
        },
      }),
    },
  ],
});
</script>

<style scoped>
.stack {
  display: grid;
  gap: 7rem;
  padding-top: 7rem;
}
@media (max-width: 700px) {
  .stack {
    gap: 5rem;
    padding-top: 4.5rem;
  }
}
</style>
