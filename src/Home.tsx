import { useCatalog } from "./catalog.js";
import { Icon } from "./icons.js";
import { Brand } from "./Resource.js";
import { Disciplines } from "./home/Disciplines.js";
import { Hero } from "./home/Hero.js";
import { MotionLab } from "./home/MotionLab.js";
import { Picks } from "./home/Picks.js";
import { Stacks } from "./home/Stacks.js";

const SHORTCUT_IDS = [
  "gsap",
  "figma",
  "three",
  "framer",
  "react",
  "tailwind",
  "astro",
] as const;

export function Home() {
  const { record, openDetail } = useCatalog();

  return (
    <main>
      <Hero />
      <section className="shortlist" aria-label="Featured resources">
        <div id="shortcuts">
          {SHORTCUT_IDS.map((id) => {
            const resource = record.get(id);
            if (!resource) return null;
            return (
              <button
                key={resource.id}
                type="button"
                data-open={resource.id}
                onClick={() => openDetail(resource.id)}
              >
                <Brand resource={resource} />
                {resource.name}
              </button>
            );
          })}
        </div>
      </section>
      <Stacks />
      <MotionLab />
      <Disciplines />
      <Picks />
      <a href="/directory/" className="end-link">
        <span>
          Explore the
          <br />
          directory.
        </span>
        <Icon name="ArrowUpRight" />
      </a>
    </main>
  );
}
