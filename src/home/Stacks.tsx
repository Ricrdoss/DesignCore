import { useState } from "react";
import { Icon } from "../icons.js";
import { Brand } from "../Resource.js";
import { useCatalog } from "../catalog.js";

interface StackDefinition {
  readonly title: string;
  readonly description: string;
  readonly tools: readonly (readonly [string, string])[];
}

const STACKS: readonly StackDefinition[] = [
  {
    title: "Creative portfolio",
    description:
      "Start with a fast gallery. Add a custom typeface, a WebGL scene for one case study and a timeline for its entrance.",
    tools: [
      ["astro", "Static pages"],
      ["fontsource", "Self-hosted type"],
      ["three", "3D scenes"],
      ["gsap", "Animation timelines"],
    ],
  },
  {
    title: "Product dashboard",
    description:
      "Fetch live data once, share it across views and let people switch between a sortable table and a chart.",
    tools: [
      ["react", "Interface"],
      ["tanstack-query", "Server data"],
      ["tanstack-table", "Sortable tables"],
      ["recharts", "Charts"],
    ],
  },
  {
    title: "Online magazine",
    description:
      "Give writers a structured editor, generate an archive of stories and serve images sized for each screen.",
    tools: [
      ["sanity", "Editorial content"],
      ["eleventy", "Static publishing"],
      ["sharp", "Image processing"],
      ["axe", "Accessibility checks"],
    ],
  },
  {
    title: "Interactive atlas",
    description:
      "Plot locations on a map, layer in a dataset and connect each point to a chart that explains the local story.",
    tools: [
      ["vite", "Development server"],
      ["maplibre", "Base map"],
      ["deck-gl", "Geospatial layers"],
      ["d3", "Data graphics"],
    ],
  },
];

const PRINT_SHEET_COUNT = 78;
const PRINT_CORNER_RADII = [68, 8, 15, 82] as const;

interface PrintRect {
  readonly key: number;
  readonly transform: string;
  readonly rx: number;
}

// The four prints share a page outline, repeated along a different path in each composition.
const STACK_PRINTS: readonly (readonly PrintRect[])[] = PRINT_CORNER_RADII.map(
  (rx, index) =>
    Array.from({ length: PRINT_SHEET_COUNT }, (_, i) => {
      const t = i / (PRINT_SHEET_COUNT - 1);
      const a = t * Math.PI * 2;
      const moves = [
        [Math.cos(a) * 107, Math.sin(a) * 87, 180 * t + 28],
        [(t - 0.5) * 250, Math.cos(a) * 43, (t - 0.5) * 68],
        [Math.sin(a) * 53, (t - 0.5) * 193, 190 * t - 30],
        [Math.cos(a) * 125, Math.sin(2 * a) * 68, 360 * t],
      ] as const;
      const [x, y, angle] = (moves[index] ?? moves[0]).map((n) => n.toFixed(2));
      return {
        key: i,
        transform: `translate(${x} ${y}) rotate(${angle})`,
        rx,
      };
    }),
);

export function Stacks() {
  const { record, saved, saveSelection, openDetail } = useCatalog();
  const [current, setCurrent] = useState(0);
  const stack = STACKS[current];
  const printRects = STACK_PRINTS[current];

  const stackIds = stack.tools.map(([id]) => id);
  const availableIds = stackIds.filter((id) => record.has(id));
  const allSaved = stackIds.every((id) => saved.has(id));

  const handleStep = (delta: number) => {
    setCurrent((index) => (index + delta + STACKS.length) % STACKS.length);
  };

  const handleSaveStack = () => {
    if (allSaved) {
      window.location.assign("/directory/?category=favorites");
      return;
    }
    if (availableIds.length > 0) {
      saveSelection(availableIds);
    }
  };

  return (
    <section id="stacks" className="chapter" aria-labelledby="stacks-title">
      <div className="section-head">
        <div>
          <p className="folio">
            <span>01</span> Curated collections
          </p>
          <h2 id="stacks-title">
            Project stacks<span className="stop">.</span>
          </h2>
        </div>
        <div className="stack-controls stepper">
          <span id="stack-count" className="stamp">
            {`0${current + 1} / 0${STACKS.length}`}
          </span>
          <button
            type="button"
            data-stack-step="-1"
            aria-label="Previous project stack"
            onClick={() => handleStep(-1)}
          >
            <Icon name="ArrowLeft" />
          </button>
          <button
            type="button"
            data-stack-step="1"
            aria-label="Next project stack"
            onClick={() => handleStep(1)}
          >
            <Icon name="ArrowRight" />
          </button>
        </div>
      </div>
      <div className="stack-layout">
        <div id="print" aria-hidden="true" data-index={current}>
          <svg
            key={current}
            viewBox="-270 -220 540 440"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.25"
          >
            {printRects.map((rect) => (
              <rect
                key={rect.key}
                transform={rect.transform}
                x={-105}
                y={-83}
                width={210}
                height={166}
                rx={rect.rx}
              />
            ))}
          </svg>
        </div>
        <div className="stack-copy">
          <h3 id="stack-heading" aria-live="polite">
            {stack.title}
          </h3>
          <p id="stack-story">{stack.description}</p>
          <div id="stack-resources">
            {stack.tools.map(([id, role]) => {
              const resource = record.get(id);
              if (!resource) return null;
              return (
                <button
                  key={id}
                  type="button"
                  data-open={id}
                  onClick={() => openDetail(id)}
                >
                  <Brand resource={resource} />
                  <strong>{resource.name}</strong>
                  <span>{role}</span>
                  <Icon name="ArrowUpRight" />
                </button>
              );
            })}
          </div>
          <button
            id="save-stack"
            disabled={!availableIds.length}
            className="explore"
            type="button"
            title={
              allSaved
                ? "View your saved resources"
                : "Add these four resources to favorites"
            }
            onClick={handleSaveStack}
          >
            {allSaved ? (
              <>
                View favorites <Icon name="ArrowRight" />
              </>
            ) : (
              <>
                <Icon name="Bookmark" />
                Save stack
              </>
            )}
          </button>
        </div>
      </div>
    </section>
  );
}
