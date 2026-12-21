import Fuse from "fuse.js";
import type { Category, Resource } from "./schema.js";

export interface SearchOptions {
  query?: string;
  category?: string;
  resourceType?: string;
  subcategory?: string;
  framework?: string;
  pricing?: string;
  openSource?: boolean;
  sort?: string;
}
const normalize = (s: string) =>
  s.toLowerCase().normalize("NFKD").replace(/\p{M}/gu, "").trim();
const synonyms = new Map(
  Object.entries({
    cinematic: ["timeline", "camera"],
    scrolling: ["scroll", "scrolltrigger"],
    animations: ["animation", "motion"],
    animate: ["animation"],
    interactive: ["interaction"],
    "3d": ["three.js", "webgl"],
    graphics: ["webgl", "canvas"],
    accessible: ["accessibility", "aria"],
    fonts: ["typography", "font"],
    typefaces: ["fonts"],
    gallery: ["inspiration"],
    photos: ["images", "photography"],
    colours: ["colors"],
    shaders: ["shader"],
    parallax: ["scroll"],
    animace: ["animation"],
    ikony: ["icons"],
    pismo: ["typography"],
    inspirace: ["inspiration"],
    vykon: ["performance"],
  }),
);
const indexFor = (rows: Resource[], categories: Category[]) => {
  const labels = new Map(categories.map((c) => [c.id, c.name]));
  const documents = rows.map((r, i) => ({
    i,
    name: normalize(r.name),
    slug: r.id,
    keywords: normalize(
      [
        r.subcategory,
        ...r.features,
        ...r.tags,
        ...r.frameworks,
        ...r.categories.map((c) => labels.get(c) ?? c),
        r.resourceType,
        ...r.additionalLinks.map((l) => l.label),
      ].join(" "),
    ),
    detail: normalize([r.description, r.details, r.bestFor].join(" ")),
  }));
  const fuse = new Fuse(documents, {
    includeScore: true,
    includeMatches: true,
    threshold: 0.3,
    ignoreLocation: true,
    keys: ["name", "slug", "keywords", "detail"],
  });
  return { documents, fuse, categories };
};
const indexes = new WeakMap<Resource[], ReturnType<typeof indexFor>>();
function scoresFor(rows: Resource[], categories: Category[], q: string) {
  let index = indexes.get(rows);
  if (!index || index.categories !== categories) {
    index = indexFor(rows, categories);
    indexes.set(rows, index);
  }
  const scores = new Map<number, number>();
  const words = q
    .split(/\s+/)
    .filter(
      (w) =>
        !/^(with|for|a|the|of|to|in|an|on|my|and|website|site|building|build|want|i|how|do|can|need|using|websites)$/.test(
          w,
        ),
    )
    .slice(0, 14);
  const terms = [...new Set(words.length ? words : [q])];
  for (const doc of index.documents) {
    let score =
      doc.name === q || doc.slug === q
        ? 100
        : doc.name.startsWith(q)
          ? 36
          : doc.name.includes(q)
            ? 28
            : 0;
    for (const term of terms) {
      const boost = (w: string) =>
        doc.name.includes(w) || doc.slug.includes(w)
          ? terms.length === 1
            ? 12
            : 8
          : doc.keywords.includes(w)
            ? 7
            : doc.detail.includes(w)
              ? 5
              : 0;
      score += Math.max(
        boost(term),
        ...(synonyms.get(term) ?? []).map((w) => boost(w) * 0.8),
      );
    }
    if (score) scores.set(doc.i, score);
  }
  if (q.length >= 3 && (!scores.size || terms.length === 1)) {
    for (const match of index.fuse.search(q)) {
      if (scores.has(match.item.i)) continue;
      // A typo in a short product name should outrank a longer title containing it.
      const nameMatch = match.matches?.some(
        (m) => m.key === "name" || m.key === "slug",
      );
      const closeness = 1 / (1 + Math.abs(q.length - match.item.name.length));
      scores.set(
        match.item.i,
        1 - (match.score ?? 1) + (nameMatch ? 1 + closeness : 0),
      );
    }
  }
  return scores;
}
export function searchResources(
  resources: Resource[],
  categories: Category[],
  options: SearchOptions = {},
): Resource[] {
  const q = normalize(options.query ?? "");
  const scores = q ? scoresFor(resources, categories, q) : null;
  const sort = options.sort ?? (q ? "relevance" : "recommended");
  const items = resources.flatMap((r, i) => {
    if (
      (scores && !scores.has(i)) ||
      (options.category &&
        options.category !== "all" &&
        !r.categories.includes(options.category)) ||
      (options.resourceType &&
        normalize(r.resourceType) !== normalize(options.resourceType)) ||
      (options.subcategory &&
        normalize(r.subcategory) !== normalize(options.subcategory)) ||
      (options.framework &&
        !r.frameworks.some(
          (f) => normalize(f) === normalize(options.framework!),
        )) ||
      (options.pricing && options.pricing !== r.pricing) ||
      (options.openSource !== undefined && options.openSource !== r.openSource)
    )
      return [];
    return [{ r, i, score: scores?.get(i) ?? 0 }];
  });
  if (sort === "alphabetical")
    items.sort((a, b) =>
      a.r.name.localeCompare(b.r.name, "en", { sensitivity: "base" }),
    );
  if (sort === "recent")
    items.sort((a, b) => b.r.added.localeCompare(a.r.added) || b.i - a.i);
  if (sort === "relevance") items.sort((a, b) => b.score - a.score);
  return items.map((x) => x.r);
}
