<template>
  <section class="wrap" data-ridge aria-labelledby="experience">
    <h2 id="experience" class="h2">Experience</h2>
    <ol>
      <li v-for="r in roles" :key="r.company" class="slab">
        <p class="muted when">
          <strong v-if="r.now">Current</strong>
          <span>{{ r.period }}</span>
          <span>{{ r.place }}</span>
        </p>
        <div>
          <h3 class="h3">{{ r.company }}</h3>
          <p class="role">{{ r.title }}</p>
          <ul v-if="r.did.length">
            <li v-for="d in r.did" :key="d">{{ d }}</li>
          </ul>
          <p v-if="r.project" class="see">
            <NuxtLink class="link" :to="`/projects/${r.project.slug}`"
              >More about the {{ r.project.name }}</NuxtLink
            >
          </p>
        </div>
      </li>
    </ol>
  </section>
</template>

<script setup>
const roles = [
  {
    company: "Orizon Labs",
    title: "Software development engineer (SDE) intern",
    period: "Dec 2026 to Jun 2027",
    place: "Remote",
    now: true,
    did: [],
  },
  {
    company: "Eli Lilly Services India",
    title: "Product software developer intern",
    period: "Jun 2026 to Nov 2026",
    place: "Bengaluru",
    did: [
      "Worked on two AI products for health economics research, Gap Assessor and Solution Innovator, which speed up evidence review and turn gaps into structured study ideas.",
      "Built across the frontend, backend and agents with Python, FastAPI, Next.js, PostgreSQL and LangChain, deployed on AWS.",
      "Built an MCP server that matches research questions to papers in PubMed, arXiv, Europe PMC and an internal library.",
    ],
  },
  {
    company: "Redhawk Consultancy",
    title: "Full-stack developer intern",
    period: "Nov 2025 to Apr 2026",
    place: "Remote",
    did: [
      "Delivered the company’s official website and cut page load time by 30%.",
      "Automated consultation follow-ups with email notifications, which reduced manual follow-ups by 40%.",
    ],
  },
  {
    company: "CHARUSAT University",
    project: { name: "Live Reporting System", slug: "live-reporting-system" },
    title: "Backend developer intern",
    period: "May 2025 to Jul 2025",
    place: "Remote",
    did: [
      "Built and launched the system that manages academic projects for over 1,000 students and 100 faculty members.",
      "Replaced a paper process for allocating projects and assigning mentors.",
    ],
  },
];
</script>

<style scoped>
ol {
  margin-top: 2.5rem;
}
ol > li {
  display: grid;
  grid-template-columns: 3fr 9fr;
  gap: 0.75rem 2rem;
  padding-block: 1.75rem;
  border-top: 2px solid var(--line);
}
.when > * {
  display: block;
}
.see {
  margin-top: 0.75rem;
  font-weight: 600;
}
.role {
  font-weight: 600;
}
ul {
  max-width: 42rem;
  margin-top: 0.75rem;
  padding-left: 1.125rem;
  list-style: square;
}
ul li + li {
  margin-top: 0.375rem;
}
ul li::marker {
  color: var(--red);
}
@media (max-width: 760px) {
  ol {
    display: grid;
    gap: 1.25rem;
    margin-top: 1.5rem;
  }
  ol > li {
    grid-template-columns: 1fr;
    gap: 0.5rem;
    padding-block: 1.25rem;
    border: 0;
  }
  .when {
    color: var(--water);
    font-weight: 600;
  }
  .when strong {
    display: block;
    width: fit-content;
    margin-bottom: 0.5rem;
    padding: 0.125rem 0.5rem;
    background: var(--red);
    color: var(--on-red);
  }
  ul {
    margin-top: 1rem;
  }
  ul li + li {
    margin-top: 0.75rem;
  }
  .when > * {
    display: inline;
  }
  .when > span:not(:last-child)::after {
    content: ", ";
  }
}
</style>
