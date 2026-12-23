<template>
  <section class="wrap about" aria-labelledby="about">
    <div class="who">
      <div class="portrait">
        <NuxtImg
          src="/pfp.jpg"
          alt="Illustrated avatar: black tousled hair and a dark red striped sweater"
          width="320"
          height="320"
          format="webp"
          loading="lazy"
        />
      </div>
      <div>
        <h2 id="about" class="h2">About me</h2>
        <p>
          I’m studying computer engineering at
          <a
            class="link"
            href="https://www.charusat.ac.in/"
            target="_blank"
            rel="noopener"
            >CHARUSAT</a
          >
          and will finish in 2027. My CGPA is 9.10. I’m on the team behind
          CodePie, and I was on the core web team at GDG CHARUSAT.
        </p>
        <div class="slab">
          <h3 class="h3">Hackathons</h3>
          <ul class="wins">
            <li v-for="[won, at] in wins" :key="at">
              <strong>{{ won }}</strong
              ><span class="sep">, </span><span>{{ at }}</span>
            </li>
          </ul>
        </div>
      </div>
    </div>
    <div class="slab">
      <h3 class="h3">What I work with</h3>
      <dl>
        <div v-for="[k, v] in tools" :key="k">
          <dt>{{ k }}</dt>
          <dd>{{ v }}</dd>
        </div>
      </dl>
    </div>
  </section>
</template>

<script setup>
const wins = [
  ["First runner-up", "Odoo x Amalthea at IIT Gandhinagar"],
  ["Top 7 finalist", "Odoo x NMIT Bengaluru"],
  ["Winner, open source contribution", "GDG TechSprint"],
];
const tools = [
  ["Languages", "TypeScript, JavaScript, Python, Go, SQL, C, C++"],
  ["Backend", "Node.js, Express, FastAPI, Prisma, Sequelize, Socket.IO"],
  ["Frontend", "React, Next.js, Tailwind CSS"],
  ["AI and agents", "LangChain, DeepAgent, Langfuse"],
  ["Databases", "PostgreSQL, MongoDB, MySQL, SQLite"],
  ["Tools", "Docker, Git, Temporal, Argo, Locust, Postman"],
];
</script>

<style scoped>
.about {
  display: grid;
  grid-template-columns: 7fr 5fr;
  gap: 3rem clamp(2rem, 6vw, 5rem);
}
.who {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 2rem;
  align-items: start;
}
/* A circle cut on the same coarse grid as the scene, with a ring around it. */
.portrait {
  --round: polygon(
    62.5% 0%,
    62.5% 4.167%,
    75% 4.167%,
    75% 8.333%,
    79.167% 8.333%,
    79.167% 12.5%,
    83.333% 12.5%,
    83.333% 16.667%,
    87.5% 16.667%,
    87.5% 20.833%,
    91.667% 20.833%,
    91.667% 25%,
    95.833% 25%,
    95.833% 37.5%,
    100% 37.5%,
    100% 62.5%,
    95.833% 62.5%,
    95.833% 75%,
    91.667% 75%,
    91.667% 79.167%,
    87.5% 79.167%,
    87.5% 83.333%,
    83.333% 83.333%,
    83.333% 87.5%,
    79.167% 87.5%,
    79.167% 91.667%,
    75% 91.667%,
    75% 95.833%,
    62.5% 95.833%,
    62.5% 100%,
    37.5% 100%,
    37.5% 95.833%,
    25% 95.833%,
    25% 91.667%,
    20.833% 91.667%,
    20.833% 87.5%,
    16.667% 87.5%,
    16.667% 83.333%,
    12.5% 83.333%,
    12.5% 79.167%,
    8.333% 79.167%,
    8.333% 75%,
    4.167% 75%,
    4.167% 62.5%,
    0% 62.5%,
    0% 37.5%,
    4.167% 37.5%,
    4.167% 25%,
    8.333% 25%,
    8.333% 20.833%,
    12.5% 20.833%,
    12.5% 16.667%,
    16.667% 16.667%,
    16.667% 12.5%,
    20.833% 12.5%,
    20.833% 8.333%,
    25% 8.333%,
    25% 4.167%,
    37.5% 4.167%,
    37.5% 0%
  );
  width: 11rem;
  padding: 8px;
  background: var(--red);
  clip-path: var(--round);
}
.portrait img {
  display: block;
  width: 100%;
  height: auto;
  clip-path: var(--round);
}
.who p {
  margin-block: 1rem 2rem;
}
.wins {
  margin-top: 0.5rem;
}
dl {
  margin-top: 0.5rem;
}
dl div {
  padding-block: 0.5rem;
  border-top: 2px solid var(--line);
}
dt {
  font-weight: 600;
}
dd {
  color: var(--muted);
}
@media (max-width: 900px) {
  .about {
    grid-template-columns: 1fr;
  }
}
/* The photo shares a row with the heading; everything else runs full width. */
@media (max-width: 560px) {
  .who {
    grid-template-columns: auto 1fr;
    gap: 0 1.25rem;
    align-items: center;
  }
  .who > div:last-child {
    display: contents;
  }
  .who > div:last-child > :not(.h2) {
    grid-column: 1 / -1;
  }
  .portrait {
    width: 7rem;
    padding: 5px;
  }
  .who p {
    margin-block: 1.25rem 1.5rem;
  }
}
@media (max-width: 760px) {
  .about {
    gap: 1.25rem;
  }
  .wins,
  dl {
    display: grid;
    gap: 0.875rem;
    margin-top: 0.875rem;
  }
  .wins strong,
  .wins span {
    display: block;
  }
  .wins .sep {
    display: none;
  }
  dl div {
    padding: 0;
    border: 0;
  }
  .wins strong,
  dt {
    color: var(--water);
  }
  dd {
    color: inherit;
  }
}
</style>
