const description =
  "Krishnapal Jadeja is a full-stack developer in Bengaluru who builds backend systems, developer tools and AI products.";

export default defineNuxtConfig({
  devtools: { enabled: true },
  modules: [
    "@nuxtjs/tailwindcss",
    "@nuxtjs/color-mode",
    "@nuxtjs/fontaine",
    "@nuxt/image",
    "@nuxt/content",
    "@nuxthq/studio",
    "@vite-pwa/nuxt",
  ],
  tailwindcss: { cssPath: "~/assets/css/main.css" },
  colorMode: {
    preference: "dark",
    fallback: "dark",
    classSuffix: "",
  },
  app: {
    head: {
      htmlAttrs: { lang: "en" },
      // Draw under the notch and home bar; the CSS keeps content clear of them.
      viewport: "width=device-width, initial-scale=1, viewport-fit=cover",
      bodyAttrs: { class: "antialiased" },
      meta: [{ name: "description", content: description }],
      link: [
        // The number makes browsers drop the old icon they have saved.
        { rel: "icon", href: "/favicon.ico?v=5", sizes: "48x48" },
        {
          rel: "icon",
          href: "/favicon-96x96.png?v=5",
          type: "image/png",
          sizes: "96x96",
        },
        { rel: "apple-touch-icon", href: "/icon-192x192.png?v=5" },
      ],
    },
  },
  routeRules: {
    "/resume": { redirect: "/krishnapal-jadeja.pdf" },
  },
  hooks: {
    // Phones never use the smooth scrolling code, so don't fetch it early.
    "build:manifest"(manifest) {
      for (const [id, file] of Object.entries(manifest))
        if (id.includes("smoother")) file.prefetch = file.preload = false;
    },
  },
  nitro: {
    prerender: {
      crawlLinks: true,
      routes: ["/", "/projects", "/sitemap.xml"],
    },
  },
  pwa: {
    registerType: "autoUpdate",
    manifest: {
      name: "Krishnapal Jadeja",
      short_name: "Krishnapal",
      description,
      theme_color: "#0c1c26",
      background_color: "#0c1c26",
      display: "standalone",
      icons: [
        { src: "/icon-192x192.png", sizes: "192x192", type: "image/png" },
        { src: "/icon-512x512.png", sizes: "512x512", type: "image/png" },
      ],
    },
    workbox: {
      // Every page is its own HTML file. Falling back to "/" would answer the
      // résumé PDF and project pages with the home page.
      navigateFallback: null,
      globPatterns: ["_nuxt/**/*.{js,css,woff2}"],
      globIgnores: ["**/smoother.*"],
    },
  },
});
