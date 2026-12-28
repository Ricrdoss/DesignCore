import { useState } from "react";
import { useCatalog } from "../catalog.js";
import { Icon } from "../icons.js";

const AREAS = [
  {
    name: "Visual design",
    categoryIds: [
      "inspiration",
      "design-tools",
      "typography",
      "colors",
      "icons",
      "images",
      "backgrounds",
    ],
  },
  {
    name: "Frontend",
    categoryIds: [
      "frameworks",
      "css",
      "components",
      "sections",
      "templates",
      "builders",
    ],
  },
  {
    name: "Motion & 3D",
    categoryIds: [
      "animation",
      "scroll",
      "3d",
      "shaders",
      "creative",
      "3d-assets",
    ],
  },
  {
    name: "Data & content",
    categoryIds: ["visualization", "data", "backend", "cms"],
  },
  {
    name: "Quality & delivery",
    categoryIds: ["accessibility", "performance", "seo", "developer-tools"],
  },
] as const;

export function Disciplines() {
  const { category, count } = useCatalog();
  const [openIndices, setOpenIndices] = useState<ReadonlySet<number>>(
    () => new Set([0]),
  );

  const handleToggle = (index: number, isOpen: boolean) => {
    setOpenIndices((previous) => {
      if (previous.has(index) === isOpen) return previous;
      const next = new Set(previous);
      if (isOpen) next.add(index);
      else next.delete(index);
      return next;
    });
  };

  return (
    <section className="chapter" id="areas" aria-labelledby="areas-title">
      <div className="area-intro">
        <p className="folio">
          <span>03</span> Category index
        </p>
        <h2 id="areas-title">
          Explore by
          <br />
          discipline<span className="stop">.</span>
        </h2>
        <a className="text-link" href="/directory/">
          Open the directory <Icon name="ArrowRight" />
        </a>
      </div>
      <div id="disciplines">
        {AREAS.map((area, index) => {
          const entries = area.categoryIds
            .map(category)
            .filter((c) => c.id !== "all");
          return (
            <details
              key={area.name}
              open={openIndices.has(index)}
              onToggle={(event) => {
                handleToggle(index, event.currentTarget.open);
              }}
            >
              <summary>
                <span>{area.name}</span>
                <small>{entries.length > 0 ? entries.length : ""}</small>
                <Icon name="ChevronDown" />
              </summary>
              <div>
                {entries.map((category) => (
                  <a
                    key={category.id}
                    href={`/directory/?category=${category.id}`}
                  >
                    <Icon name={category.id} />
                    {category.name}
                    <span>{count(category.id)}</span>
                    <Icon name="ArrowUpRight" />
                  </a>
                ))}
              </div>
            </details>
          );
        })}
      </div>
    </section>
  );
}
