import { all, el, esc } from "./dom.js";
import { icon } from "./icons.js";
import type { Category, Resource } from "./schema.js";

const stacks = [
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
const areas = [
  [
    "Visual design",
    "inspiration design-tools typography colors icons images backgrounds",
  ],
  ["Frontend", "frameworks css components sections templates builders"],
  ["Motion & 3D", "animation scroll 3d shaders creative 3d-assets"],
  ["Data & content", "visualization data backend cms"],
  ["Quality & delivery", "accessibility performance seo developer-tools"],
] as const;
type Context = {
  record: Map<string, Resource>;
  categories: Category[];
  brand: (r: Resource) => string;
  cover: (r: Resource) => string;
  saved: Set<string>;
  saveSelection: (ids: string[]) => void;
};

// The four prints share a page outline, repeated along a different path in each composition.
function print(index: number) {
  const lines = Array.from({ length: 78 }, (_, i) => {
    const t = i / 77,
      a = t * Math.PI * 2;
    const move = [
      [Math.cos(a) * 107, Math.sin(a) * 87, 180 * t + 28],
      [(t - 0.5) * 250, Math.cos(a) * 43, (t - 0.5) * 68],
      [Math.sin(a) * 53, (t - 0.5) * 193, 190 * t - 30],
      [Math.cos(a) * 125, Math.sin(2 * a) * 68, 360 * t],
    ][index];
    const [x, y, angle] = move.map((n) => n.toFixed(2));
    return (
      '<rect transform="translate(' +
      x +
      " " +
      y +
      ") rotate(" +
      angle +
      ')" x="-105" y="-83" width="210" height="166" rx="' +
      [68, 8, 15, 82][index] +
      '"/>'
    );
  }).join("");
  return (
    '<svg viewBox="-270 -220 540 440" fill="none" stroke="currentColor" stroke-width="1.25">' +
    lines +
    "</svg>"
  );
}

export function discover({
  record,
  categories,
  brand,
  cover,
  saved,
  saveSelection,
}: Context) {
  const printPanel = el("print"),
    saveButton = el<HTMLButtonElement>("save-stack");
  let current = 0;
  const selection = () => stacks[current].tools.map(([id]) => id);
  const updateButton = () => {
    const done = selection().every((id) => saved.has(id));
    saveButton.innerHTML = done
      ? "View favorites " + icon("ArrowRight")
      : icon("Bookmark") + "Save stack";
    saveButton.title = done
      ? "View your saved resources"
      : "Add these four resources to favorites";
  };
  const renderStack = (next: number) => {
    current = (next + stacks.length) % stacks.length;
    const stack = stacks[current];
    el("stack-count").textContent =
      "0" + (current + 1) + " / 0" + stacks.length;
    el("stack-heading").textContent = stack.title;
    el("stack-story").textContent = stack.description;
    printPanel.dataset.index = String(current);
    printPanel.innerHTML = print(current);
    el("stack-resources").innerHTML = stack.tools
      .map(([id, role]) => {
        const r = record.get(id)!;
        return (
          '<button data-open="' +
          id +
          '">' +
          brand(r) +
          "<strong>" +
          esc(r.name) +
          "</strong><span>" +
          esc(role) +
          "</span>" +
          icon("ArrowUpRight") +
          "</button>"
        );
      })
      .join("");
    updateButton();
  };
  renderStack(0);
  all("[data-stack-step]").forEach(
    (n) =>
      (n.onclick = () => renderStack(current + Number(n.dataset.stackStep))),
  );
  saveButton.onclick = () => {
    const ids = selection();
    if (ids.every((id) => saved.has(id)))
      location.assign("/directory/?category=favorites");
    else saveSelection(ids);
  };
  const rows = [...record.values()];
  const groups = areas.map(([name, ids], i) => {
    const entries = ids
      .split(" ")
      .map((id) => categories.find((c) => c.id === id))
      .filter((c): c is Category => !!c);
    return (
      "<details " +
      (i === 0 ? "open" : "") +
      "><summary><span>" +
      name +
      "</span><small>" +
      entries.length +
      "</small>" +
      icon("ChevronDown") +
      "</summary><div>" +
      entries
        .map(
          (c) =>
            '<a href="/directory/?category=' +
            c.id +
            '">' +
            icon(c.id) +
            esc(c.name) +
            "<span>" +
            rows.filter((r) => r.categories.includes(c.id)).length +
            "</span>" +
            icon("ArrowUpRight") +
            "</a>",
        )
        .join("") +
      "</div></details>"
    );
  });
  el("disciplines").innerHTML = groups.join("");
  el("pick-grid").innerHTML = ["paper-shaders", "open-doodles", "three"]
    .map((id) => {
      const r = record.get(id)!;
      return (
        '<button data-open="' +
        id +
        '">' +
        cover(r) +
        '<span class="pick-name">' +
        esc(r.name) +
        icon("ArrowUpRight") +
        '</span><span class="pick-note">' +
        esc(r.description) +
        "</span></button>"
      );
    })
    .join("");
  setupMotion();
  return updateButton;
}

function setupMotion() {
  const presets = [
    [0.65, 0, 0.35, 1],
    [0.16, 1, 0.3, 1],
    [0.34, 1.56, 0.64, 1],
    [0, 0, 1, 1],
  ];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const path = document.querySelector<SVGPathElement>("#curve")!;
  const tracer = document.querySelector<SVGCircleElement>("#tracer")!;
  const spines = el("spines");
  spines.innerHTML = "<i></i>".repeat(25);
  const blades = all("#spines i");
  const names = all("[data-ease]");
  let current = 0,
    frame = 0;
  let runs: Animation[] = [];
  function stop() {
    cancelAnimationFrame(frame);
    runs.forEach((a) => a.cancel());
    runs = [];
    tracer.setAttribute("cx", "190");
    tracer.setAttribute("cy", "28");
  }
  function play() {
    stop();
    const [x1, y1, x2, y2] = presets[current];
    const duration = 1000;
    const easing = el("ease-css").textContent!;
    runs = blades.map((item, i) =>
      item.animate(
        [
          { transform: "rotate(-24deg) scaleY(.78)" },
          { transform: "translateY(-14%) rotate(24deg) scaleY(1.03)" },
        ],
        {
          duration,
          delay: i * 22,
          easing,
          fill: "backwards",
          direction: "alternate",
          iterations: 2,
        },
      ),
    );
    const start = performance.now();
    function draw(now: number) {
      const phase = Math.min(2, Math.max(0, (now - start) / duration));
      const time = 1 - Math.abs(1 - phase);
      const value = (t: number, a: number, b: number) =>
        3 * t * (1 - t) * ((1 - t) * a + t * b) + t ** 3;
      // Solve x(t) for the normalized elapsed time, then plot the corresponding y(t).
      let low = 0,
        high = 1;
      for (let i = 0; i < 14; i++) {
        const mid = (low + high) / 2;
        if (value(mid, x1, x2) < time) low = mid;
        else high = mid;
      }
      tracer.setAttribute("cx", String(10 + 180 * time));
      tracer.setAttribute("cy", String(172 - value(high, y1, y2) * 144));
      if (phase < 2) frame = requestAnimationFrame(draw);
    }
    frame = requestAnimationFrame(draw);
  }
  function select(index: number, preview: boolean) {
    stop();
    current = index;
    const [x1, y1, x2, y2] = presets[current];
    names.forEach((b, i) =>
      b.setAttribute("aria-pressed", String(index === i)),
    );
    path.setAttribute(
      "d",
      "M10 172 C" +
        (10 + x1 * 180) +
        " " +
        (172 - y1 * 144) +
        " " +
        (10 + x2 * 180) +
        " " +
        (172 - y2 * 144) +
        " 190 28",
    );
    el("ease-css").textContent =
      "cubic-bezier(" + presets[current].join(", ") + ")";
    el("lab-status").textContent = "";
    if (preview && !reduced.matches) play();
  }
  select(0, false);
  names.forEach((n, i) => (n.onclick = () => select(i, true)));
  el("replay").onclick = play;
  el("copy-ease").onclick = async () => {
    try {
      await navigator.clipboard.writeText(el("ease-css").textContent!);
      el("lab-status").textContent = "Timing function copied";
    } catch {
      const range = document.createRange();
      range.selectNodeContents(el("ease-css"));
      const selection = window.getSelection();
      selection?.removeAllRanges();
      selection?.addRange(range);
      el("lab-status").textContent =
        "Text selected. Use your device’s copy command.";
    }
  };
  reduced.addEventListener("change", stop);
  let introduced = false;
  new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) stop();
      else if (!introduced) {
        introduced = true;
        if (!reduced.matches) play();
      }
    },
    { threshold: 0.35 },
  ).observe(el("track"));
}
