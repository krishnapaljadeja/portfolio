import { serverQueryContent } from "#content/server";

export default defineEventHandler(async (event) => {
  const base = "https://krishnapaljadeja.com";
  const projects = await serverQueryContent(event, "/projects").find();
  const paths = [
    "",
    "/projects",
    ...projects.map((p) => `/projects/${p.slug}`),
  ];
  setHeader(event, "content-type", "application/xml");
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${paths.map((p) => `  <url><loc>${base}${p}</loc></url>`).join("\n")}
</urlset>
`;
});
