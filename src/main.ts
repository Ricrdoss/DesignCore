import "@fontsource-variable/geist";
import { icon } from "./icons.js";
import { searchResources } from "./search.js";
import type { Category, Resource } from "./schema.js";
import { el, all, esc } from "./dom.js";

const dialog = (id: string) => el<HTMLDialogElement>(id);
const inDirectory = !!document.getElementById("directory");
const read = (key: string) => {
  try {
    return localStorage.getItem("dc." + key);
  } catch {
    return null;
  }
};
function save(key: string, value: string) {
  try {
    localStorage.setItem("dc." + key, value);
  } catch {
    notify("Changes will only last for this visit.");
  }
}
let timer = 0;
function notify(message: string) {
  const t = el("toast");
  t.hidden = false;
  t.innerText = message;
  clearTimeout(timer);
  timer = window.setTimeout(() => (t.hidden = true), 2200);
}
const palette = dialog("palette"),
  detail = dialog("detail"),
  filters = dialog("filter-panel"),
  menu = dialog("categories"),
  nav = el("nav"),
  gallery = el("collection");
const input = el<HTMLInputElement>("query"),
  sort = el<HTMLSelectElement>("sort");
const collapsed = matchMedia("(max-width: 1030px)");
const saved = new Set<string>();
try {
  for (const id of JSON.parse(read("favorites") ?? "[]"))
    if (typeof id === "string") saved.add(id);
} catch {}
const state = {
  category: "all",
  query: "",
  sort: "recommended",
  view: read("view") === "list" ? "list" : "grid",
  limit: 24,
  resourceType: "",
  subcategory: "",
  framework: "",
  pricing: "",
  openSource: false,
};
const facets = ["subcategory", "resourceType", "framework", "pricing"] as const;
const facetNames = {
  subcategory: "Subcategory",
  resourceType: "Type",
  framework: "Framework",
  pricing: "Pricing",
};
const labels: Record<string, string> = {
  free: "Free",
  freemium: "Freemium",
  paid: "Paid",
};
const special: Category[] = [
  {
    id: "all",
    name: "All resources",
    description: "The curated resource library for exceptional web design.",
  },
  {
    id: "recent",
    name: "Recently added",
    description:
      "The latest additions to the library, in reverse order of entry.",
  },
  {
    id: "favorites",
    name: "Favorites",
    description: "Your bookmarked resources, saved on this device.",
  },
];
const resources: Resource[] = [],
  categories: Category[] = [];
const record = new Map<string, Resource>();
const category = (id: string) =>
  [...special, ...categories].find((c) => c.id === id) ?? special[0];
const isFavorite = (r: Resource) => saved.has(r.id);
const unique = (values: string[]) => [...new Set(values)].sort();
const values = (key: (typeof facets)[number]) =>
  key === "subcategory"
    ? unique(resources.map((r) => r.subcategory).filter(Boolean))
    : key === "framework"
      ? unique(resources.flatMap((r) => r.frameworks))
      : key === "pricing"
        ? Object.keys(labels).filter((price) =>
            resources.some((r) => r.pricing === price),
          )
        : unique(resources.map((r) => r.resourceType));
const opts = (key: (typeof facets)[number]) =>
  '<option value="">All ' +
  (key === "pricing"
    ? "prices"
    : key === "subcategory"
      ? "subcategories"
      : facetNames[key].toLowerCase() + "s") +
  "</option>" +
  values(key)
    .map(
      (v) =>
        '<option value="' +
        esc(v) +
        '">' +
        esc(key === "pricing" ? labels[v] : v) +
        "</option>",
    )
    .join("");
function theme() {
  const isDark = document.documentElement.dataset.theme === "dark";
  el("theme").innerHTML = icon(isDark ? "Sun" : "Moon");
  const label = "Switch to " + (isDark ? "light" : "dark") + " mode";
  el("theme").title = label;
  el("theme").setAttribute("aria-label", label);
}
function navigate(id: string, replace = false) {
  if (menu.open) menu.close();
  if (dialog("picker").open) dialog("picker").close();
  state.category = id;
  state.query = "";
  state.sort = id === "recent" ? "recent" : "recommended";
  resetFilters();
  if (!replace) writeLocation();
  render(true);
  el("content").focus({ preventScroll: true });
}
function toggleNav() {
  if (!collapsed.matches && menu.open) menu.close();
  (collapsed.matches ? menu : el("rail")).append(nav);
}
function navigation() {
  const link = (c: Category) => {
    const number =
      c.id === "all"
        ? resources.length
        : c.id === "recent"
          ? 0
          : c.id === "favorites"
            ? saved.size
            : resources.filter((r) => r.categories.includes(c.id)).length;
    return `<a href="/directory/${c.id === "all" ? "" : "?category=" + c.id}" data-category="${c.id}">${icon(c.id)}<span>${esc(c.name)}</span><small>${number || ""}</small></a>`;
  };
  nav.innerHTML =
    special.map(link).join("") +
    '<div class="rule"></div><h2>Categories</h2>' +
    categories.map(link).join("");
  el("topic-list").innerHTML = categories.map(link).join("");
}
const linkedMarks = new Set(["framer", "framer-gallery", "commons"]);
function brand(r: Resource, canLink = false) {
  const link = linkedMarks.has(r.id);
  if (!r.logo || (link && !canLink)) {
    return `<span class="logo initials" aria-hidden="true">${esc(r.name[0])}</span>`;
  }
  const image = `<img class="logo" src="${r.logo}" alt="" loading="lazy" width="26" height="26">`;
  return link
    ? `<a class="brand-source" aria-label="Visit ${esc(r.name)}" href="${esc(r.website)}" target="_blank" rel="noopener noreferrer">${image}</a>`
    : image;
}
function cover(r: Resource, large = false) {
  if (r.previewImage)
    return `<div class="cover"><img src="${r.previewImage}" width="780" height="406" alt="${large ? esc(r.name) + " preview" : ""}" decoding="async" ${large ? "" : 'loading="lazy"'}></div>`;
  // Give each text cover a stable palette and an original line pattern.
  let seed = 0;
  for (const char of r.id) seed = (seed * 31 + char.charCodeAt(0)) >>> 0;
  const sweep = 12 + (seed % 56);
  const paths = Array.from(
    { length: 16 },
    (_, i) =>
      `M-8 ${sweep + i * 4} Q${28 + i * 4} ${24 + i * 2} ${64 + i * 6} -6 M${176 + i * 6} 174 Q${224 + i * 5} ${98 + i * 4} 328 ${76 + i * 5}`,
  ).join(" ");
  const art = `<svg class="line-art" aria-hidden="true" viewBox="0 0 320 166" preserveAspectRatio="none"><path d="${paths}" fill="none" stroke="currentColor" stroke-width=".85"/></svg>`;
  return `<div class="cover fallback c${seed % 6}">${art}${r.logo && !linkedMarks.has(r.id) ? brand(r) : icon(r.categories[0])}<span>${esc(r.name)}</span></div>`;
}
const favorite = (r: Resource) =>
  `<button class="icon mark" data-save="${r.id}" aria-pressed="${isFavorite(r)}" aria-label="Favorite ${esc(r.name)}" title="${isFavorite(r) ? "Remove from favorites" : "Add to favorites"}">${icon("Bookmark")}</button>`;
const meta = (r: Resource) =>
  `<div class="meta"><span>${icon(r.categories[0])}${esc(category(r.categories[0]).name)}</span>${labels[r.pricing] ? "<span>" + labels[r.pricing] + "</span>" : ""}</div>`;
function card(r: Resource) {
  return `<article class="card">${state.view === "grid" ? cover(r) : ""}
 <div class="copy"><div class="card-line">${brand(r, true)}<h3><button class="open" data-open="${r.id}">${esc(r.name)}</button></h3>${favorite(r)}</div>
 <p>${esc(r.description)}</p>${meta(r)}</div></article>`;
}
function resetFilters() {
  Object.assign(state, {
    framework: "",
    resourceType: "",
    subcategory: "",
    pricing: "",
    openSource: false,
  });
}
function readLocation() {
  const params = new URLSearchParams(location.search);
  state.category = category(params.get("category") ?? "all").id;
  state.query = (params.get("q") ?? "").slice(0, 160);
  state.sort = state.query
    ? "relevance"
    : state.category === "recent"
      ? "recent"
      : "recommended";
  resetFilters();
}
function writeLocation() {
  const url = new URL(location.href);
  url.search = "";
  url.hash = "";
  if (state.category !== "all")
    url.searchParams.set("category", state.category);
  if (state.query) url.searchParams.set("q", state.query);
  if (url.href !== location.href) history.pushState(null, "", url);
}
function selection() {
  const rows = searchResources(resources, categories, {
    ...state,
    openSource: state.openSource || undefined,
    category: special.some((c) => c.id === state.category)
      ? undefined
      : state.category,
  });
  return state.category === "favorites" ? rows.filter(isFavorite) : rows;
}
function updateFavoriteCount() {
  const count = saved.size ? String(saved.size) : "";
  const badge = document.querySelector<HTMLElement>(".badge")!;
  badge.hidden = !count;
  badge.textContent = count;
  nav.querySelector("[data-category=favorites] small")!.textContent = count;
  updateStack();
}
let updateStack: () => void = () => {};
function render(reset = false) {
  if (reset) {
    state.limit = 24;
    el("directory").scrollIntoView({ block: "start", behavior: "instant" });
  }
  const c = category(state.category);
  const matches = selection();
  const title = state.query ? "Search results" : c.name;
  el("directory-title").textContent = title;
  document.title = title + " — DesignCore";
  el("subtitle").textContent = state.query
    ? "Matches for “" + state.query + "” in " + c.name.toLowerCase() + "."
    : c.description;
  el("count").textContent = String(matches.length);
  el("status").textContent = matches.length + " resources found";
  el("open-search").querySelector(".placeholder")!.textContent =
    state.query || "Search resources";
  sort.value = state.sort;
  el("sort-text").textContent = sort.selectedOptions[0].text;
  for (const a of all("[data-category]")) {
    if (a.dataset.category === c.id) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  }
  updateFavoriteCount();
  for (const b of all("[data-view]"))
    b.setAttribute("aria-pressed", String(b.dataset.view === state.view));
  const entries = facets.filter((k) => state[k]).map((k) => [k, state[k]]);
  if (state.openSource) entries.push(["openSource", "Open source"]);
  el("filter-count").hidden = !entries.length;
  el("filter-count").textContent = String(entries.length);
  const chips = state.query ? [["query", state.query], ...entries] : entries;
  el("chips").innerHTML = chips
    .map(
      ([key, val]) =>
        `<button data-remove="${key}">${esc(key === "pricing" ? labels[val] : val)}${icon("X")}</button>`,
    )
    .join("");
  gallery.className = state.view;
  if (reset && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    gallery.animate(
      [
        { opacity: 0.42, transform: "translateY(7px)" },
        { opacity: 1, transform: "translateY(0)" },
      ],
      { duration: 225, easing: "ease-out" },
    );
  }
  const emptyFavorites = c.id === "favorites" && !saved.size;
  gallery.innerHTML =
    matches.slice(0, state.limit).map(card).join("") ||
    `<div class="empty">${icon(emptyFavorites ? "Bookmark" : "Search")}<h2>${emptyFavorites ? "No favorites yet" : "No resources found"}</h2><p>${emptyFavorites ? "Use the bookmark on any resource to save it here." : "Try a different search or remove a filter."}</p><button class="control" data-reset>${emptyFavorites ? "Browse all resources" : "Clear search and filters"}</button></div>`;
  el("more").hidden = matches.length <= state.limit;
  el("more").innerText =
    "Show " + Math.min(24, matches.length - state.limit) + " more resources";
}
function toggleFavorite(id: string) {
  const r = record.get(id)!;
  if (saved.has(id)) saved.delete(id);
  else saved.add(id);
  save("favorites", JSON.stringify([...saved]));
  for (const btn of all('[data-save="' + id + '"]')) {
    btn.setAttribute("aria-pressed", String(saved.has(id)));
    btn.title = saved.has(id) ? "Remove from favorites" : "Add to favorites";
  }
  updateFavoriteCount();
  if (state.category === "favorites") {
    const next = (
      document.activeElement?.closest("article")?.nextElementSibling ??
      document.activeElement?.closest("article")?.previousElementSibling
    )
      ?.querySelector("button.mark")
      ?.getAttribute("data-save");
    render();
    if (!detail.open)
      (next
        ? gallery.querySelector<HTMLElement>('[data-save="' + next + '"]')
        : null
      )?.focus();
  }
  el("status").textContent = r.name + (saved.has(id) ? " saved" : " removed");
}
function external(url: string, name: string, cls = "") {
  return `<a class="${cls}" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(name)}${icon("ArrowUpRight")}</a>`;
}
const closeButton =
  '<button class="icon" data-close aria-label="Close">' +
  icon("X") +
  "</button>";
function showDetail(id: string) {
  if (palette.open) palette.close();
  const r = record.get(id)!;
  const links = new Map<string, string>();
  if (r.documentation) links.set(r.documentation, "Documentation");
  if (r.github) links.set(r.github, "GitHub");
  if (r.installation)
    links.set(
      r.installation,
      r.installation === r.documentation
        ? "Installation guide"
        : "Installation",
    );
  for (const l of r.additionalLinks)
    if (!links.has(l.url)) links.set(l.url, l.label);
  const destination = links.get(r.website);
  links.delete(r.website);
  const extra = [...links].map(([url, label]) => external(url, label)).join("");
  const line = (title: string, value: string | null) =>
    value ? `<div><dt>${title}</dt><dd>${esc(value)}</dd></div>` : "";
  detail.innerHTML = `<div class="dialog-heading">${brand(r, true)}<h2 id="detail-title">${esc(r.name)}</h2>${favorite(r)}${closeButton}</div>
 <div class="detail-body">${cover(r, true)}<p class="lede">${esc(r.description)}</p>
 <div class="destinations">${external(r.website, destination === "GitHub" ? "Visit GitHub" : destination === "Documentation" ? "Visit documentation" : "Visit website", "primary")}<button class="control" data-copy="${id}">${icon("Copy")}Copy URL</button></div>
 <div role="status" id="copy-status"></div>
 ${extra ? '<div class="extra">' + extra + "</div>" : ""}
 <p class="detail-text">${esc(r.details)}</p>
 <dl>${line("Best for", r.bestFor)}${line("Features", r.features.join(" · "))}${line("Consider", r.limitations)}${line("Category", r.categories.map((id) => category(id).name).join(", "))}${line("Subcategory", r.subcategory)}${line("Frameworks", r.frameworks.join(", "))}${line("Pricing", labels[r.pricing])}${line("License", r.license)}${line("Tags", r.tags.slice(0, 6).join(", "))}</dl>
 ${r.relatedResources.length ? "<h3>Related resources</h3>" : ""}${r.relatedResources
   .map((k) => record.get(k)!)
   .map(
     (s) =>
       `<button class="result" data-open="${s.id}">${brand(s)}${esc(s.name)}${icon("ChevronRight")}</button>`,
   )
   .join("")}
 <a class="removal-link" href="/content-removal/#resource=${encodeURIComponent(id)}">Request a correction or removal</a></div>`;
  if (!detail.open) detail.showModal();
  detail.scrollTop = 0;
  detail
    .querySelector<HTMLButtonElement>("[data-close]")!
    .focus({ preventScroll: true });
}
async function copy(id: string) {
  const url = record.get(id)!.website;
  try {
    await navigator.clipboard.writeText(url);
    el("copy-status").textContent = "URL copied";
  } catch {
    const box = document.createElement("input");
    box.value = url;
    box.readOnly = true;
    box.setAttribute("aria-label", "Website URL");
    el("copy-status").replaceChildren(box);
    box.select();
  }
}
let matches: Resource[] = [],
  active = -1;
function openSearch() {
  if (document.querySelector("dialog[open]")) return;
  input.value = state.query;
  palette.showModal();
  input.select();
  suggest();
}
function suggest() {
  const q = input.value.trim();
  matches = searchResources(resources, categories, { query: q });
  active = -1;
  input.removeAttribute("aria-activedescendant");
  el("match-count").textContent = q
    ? matches.length + " results"
    : "Recommended resources";
  el("matches").innerHTML =
    matches
      .slice(0, 8)
      .map(
        (r, i) =>
          `<div class="result" role="option" aria-selected="false" id="match-${i}" data-open="${r.id}">${brand(r)}${esc(r.name)}<small>${esc(category(r.categories[0]).name)}</small></div>`,
      )
      .join("") || "<p>Try a shorter name or another keyword.</p>";
  el("all-results").innerHTML =
    (q ? "View all results" : "Browse all resources") + icon("ArrowUpRight");
}
function fullResults() {
  state.query = input.value.trim();
  if (!inDirectory) {
    const url = new URL("/directory/", location.href);
    if (state.query) url.searchParams.set("q", state.query);
    palette.close();
    location.assign(url);
    return;
  }
  state.sort = state.query ? "relevance" : "recommended";
  state.category = "all";
  resetFilters();
  palette.close();
  writeLocation();
  render(true);
  el("content").focus({ preventScroll: true });
}
function openFilters() {
  const choices = [special[0], ...categories];
  const categoryField =
    state.category === "favorites" || state.category === "recent"
      ? ""
      : `<label>Category<select name="category">${choices.map((c) => `<option value="${c.id}">${esc(c.name)}</option>`).join("")}</select></label>`;
  el("filter-inputs").innerHTML =
    categoryField +
    facets
      .map(
        (k) =>
          `<label>${facetNames[k]}<select name="${k}">${opts(k)}</select></label>`,
      )
      .join("") +
    '<label><input type="checkbox" name="openSource"> Open source only</label>';
  if (categoryField)
    filters.querySelector<HTMLSelectElement>("[name=category]")!.value =
      state.category;
  const cat = filters.querySelector<HTMLSelectElement>("[name=category]");
  const sub = filters.querySelector<HTMLSelectElement>("[name=subcategory]")!;
  const updateOptions = () => {
    const available = new Set(
      resources
        .filter(
          (r) =>
            !cat || cat.value === "all" || r.categories.includes(cat.value),
        )
        .map((r) => r.subcategory),
    );
    for (const option of sub.options)
      option.hidden = !!option.value && !available.has(option.value);
    if (!available.has(sub.value)) sub.value = "";
  };
  if (cat) cat.onchange = updateOptions;
  el("filter-form").onreset = () => {
    // Reset selects "All resources", so every subcategory is available again.
    for (const option of sub.options) option.hidden = false;
  };
  updateOptions();
  for (const k of facets)
    filters.querySelector<HTMLSelectElement>("[name=" + k + "]")!.value =
      state[k];
  filters.querySelector<HTMLInputElement>("input")!.checked = state.openSource;
  filters.showModal();
}
function info(kind: string) {
  const contribute = kind === "contribute";
  dialog("info").innerHTML =
    `<div class="dialog-heading"><h2 id="info-title">${contribute ? "Contribute a resource" : "About DesignCore"}</h2>${closeButton}</div><div class="detail-body"><p>${contribute ? "Suggest a resource through the project repository. Include its official URL, a short description, a category and the source of any pricing or license details." : "DesignCore is a curated directory of tools, references and libraries for web designers and developers. Recommendations follow editorial choices. Favorites stay in this browser."}</p><a class="control" href="${contribute ? "/contributing.txt" : "/llms.txt"}">Read the guide ${icon("BookOpen")}</a></div>`;
  dialog("info").showModal();
}
function setup() {
  navigation();
  theme();
  if (inDirectory) setupDirectory();
  else {
    updateFavoriteCount();
    setupCover();
    import("./discover.js")
      .then(({ discover }) => {
        updateStack = discover({
          record,
          categories,
          brand,
          cover,
          saved,
          saveSelection: (ids) => {
            for (const id of ids) if (!saved.has(id)) toggleFavorite(id);
            el("status").textContent = "Stack saved to favorites";
          },
        });
      })
      .catch(() => {
        el("stack-story").textContent =
          "The selection could not load. Reload the page to try again.";
      });
  }
  const syncSaved = () => {
    try {
      const current: unknown = JSON.parse(read("favorites") ?? "[]");
      if (!Array.isArray(current)) return;
      saved.clear();
      current.forEach((id) => {
        if (record.has(id)) saved.add(id);
      });
      updateFavoriteCount();
      if (inDirectory) render();
      if (detail.open) {
        const selected =
          detail.querySelector<HTMLElement>("[data-save]")?.dataset.save;
        if (selected) showDetail(selected);
      }
    } catch {
      /* Keep in-memory favorites when browser storage is blocked. */
    }
  };
  window.addEventListener("pageshow", (e) => {
    if (e.persisted) syncSaved();
  });
  window.addEventListener("storage", (e) => {
    if (e.key === "dc.favorites" || e.key === null) syncSaved();
  });
  el("open-search").querySelector("kbd")!.textContent = /Mac|iPhone|iPad/.test(
    navigator.platform,
  )
    ? "⌘ K"
    : "Ctrl K";
  all("[data-icon]").forEach((n) => (n.innerHTML = icon(n.dataset.icon!)));
  el("theme").onclick = () => {
    const t =
      document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = t;
    save("theme", t);
    theme();
  };
  el("open-search").onclick = el("mobile-search").onclick = openSearch;
  el("menu").onclick = () => menu.showModal();
  el("topics").onclick = () => dialog("picker").showModal();
  input.oninput = suggest;
  input.onkeydown = (e) => {
    if (!["ArrowDown", "ArrowUp"].includes(e.key)) return;
    e.preventDefault();
    const options = all("#matches [role=option]");
    if (!options.length) return;
    active =
      active === -1
        ? e.key === "ArrowDown"
          ? 0
          : options.length - 1
        : (active + (e.key === "ArrowDown" ? 1 : -1) + options.length) %
          options.length;
    options.forEach((op, i) =>
      op.setAttribute("aria-selected", String(active === i)),
    );
    input.setAttribute("aria-activedescendant", options[active].id);
    options[active].scrollIntoView({ block: "nearest" });
  };
  el("search-form").onsubmit = (e) => {
    e.preventDefault();
    if (active !== -1) showDetail(matches[active].id);
    else fullResults();
  };
  el("all-results").onclick = fullResults;
  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      if (palette.open) palette.close();
      else openSearch();
    }
  });
  bindActions();
}
function setupDirectory() {
  toggleNav();
  collapsed.addEventListener("change", toggleNav);
  readLocation();
  render();
  el("pick-category").onclick = () => menu.showModal();
  el("filters").onclick = openFilters;
  el("filter-form").onsubmit = (e) => {
    e.preventDefault();
    const data = new FormData(el<HTMLFormElement>("filter-form"));
    if (data.has("category")) state.category = String(data.get("category"));
    for (const key of facets) state[key] = String(data.get(key) ?? "");
    state.openSource = data.has("openSource");
    filters.close();
    writeLocation();
    render(true);
  };
  sort.onchange = () => {
    state.sort = sort.value;
    render(true);
  };
  el("more").onclick = () => {
    const start = state.limit;
    state.limit += 24;
    const rows = selection();
    gallery.insertAdjacentHTML(
      "beforeend",
      rows.slice(start, state.limit).map(card).join(""),
    );
    el("more").hidden = rows.length <= state.limit;
    el("more").innerText =
      "Show " + Math.min(24, rows.length - state.limit) + " more resources";
    gallery.children[start]
      ?.querySelector<HTMLElement>(".open")
      ?.focus({ preventScroll: true });
  };
  window.addEventListener("popstate", () => {
    document
      .querySelectorAll<HTMLDialogElement>("dialog[open]")
      .forEach((d) => d.close());
    readLocation();
    render(true);
  });
}
function bindActions() {
  for (const d of document.querySelectorAll("dialog")) {
    d.addEventListener("click", (e) => {
      if (e.target === d) {
        const b = d.getBoundingClientRect();
        if (
          e.clientX < b.left ||
          e.clientX > b.right ||
          e.clientY < b.top ||
          e.clientY > b.bottom
        )
          d.close();
      }
    });
  }
  document.addEventListener("click", (e) => {
    const target = (e.target as Element).closest<HTMLElement>(
      "button,a,[role=option]",
    );
    if (!target) return;
    const d = target.dataset;
    if (d.close !== undefined) target.closest("dialog")?.close();
    if (d.category && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) {
      if (inDirectory) {
        e.preventDefault();
        navigate(d.category);
      } else {
        target.closest("dialog")?.close();
      }
    }
    if (d.view) {
      state.view = d.view;
      save("view", state.view);
      render();
    }
    if (d.open) showDetail(d.open);
    if (d.save) toggleFavorite(d.save);
    if (d.copy) void copy(d.copy);
    if (d.info) info(d.info);
    if (d.reset !== undefined)
      navigate(
        saved.size === 0 && state.category === "favorites"
          ? "all"
          : state.category,
      );
    if (d.remove) {
      if (d.remove === "query") {
        state.query = "";
        state.sort = "recommended";
        writeLocation();
      }
      if (d.remove === "openSource") state.openSource = false;
      for (const k of facets) if (d.remove === k) state[k] = "";
      render(true);
      el("filters").focus();
    }
  });
}
function setupCover() {
  el("inventory").innerHTML =
    resources.length +
    ' resources <i aria-hidden="true"></i> ' +
    categories.length +
    " categories";
  el("shortcuts").innerHTML = [
    "gsap",
    "figma",
    "three",
    "framer",
    "react",
    "tailwind",
    "astro",
  ]
    .map((id) => record.get(id))
    .filter((r): r is Resource => !!r)
    .map(
      (r) => `<button data-open="${r.id}">${brand(r)}${esc(r.name)}</button>`,
    )
    .join("");
  el("surprise").onclick = () =>
    showDetail(resources[Math.floor(Math.random() * resources.length)].id);
  const reduced = matchMedia("(prefers-reduced-motion:reduce)");
  const canvas = el<HTMLCanvasElement>("form");
  const still = el<HTMLImageElement>("still");
  const mobileStill = el<HTMLSourceElement>("mobile-still");
  let step = 0;
  function feature(next: number) {
    step = (next + 3) % 3;
    const c = category(["3d", "animation", "shaders"][step]);
    el("position").textContent = "0" + (step + 1) + " / 03";
    const target = el<HTMLAnchorElement>("feature");
    target.innerHTML = esc(c.name) + icon("ArrowUpRight");
    target.href = "/directory/?category=" + c.id;
    target.dataset.category = c.id;
    if (canvas.dataset.form !== String(step)) {
      canvas.dataset.form = String(step);
      mobileStill.srcset = "/fold-" + step + "-small.webp";
      still.src = "/fold-" + step + ".webp";
      canvas.dispatchEvent(new Event("change-form"));
      if (!reduced.matches)
        target.animate(
          [
            { opacity: 0, transform: "translateX(-6px)" },
            { opacity: 1, transform: "none" },
          ],
          { duration: 270 },
        );
    }
  }
  feature(0);
  all("[data-step]").forEach(
    (n) => (n.onclick = () => feature(step + Number(n.dataset.step))),
  );
}
function watchCover() {
  const supportsMotion = matchMedia(
    "(min-width:761px) and (prefers-reduced-motion:no-preference)",
  );
  let formVisible = false;
  const observer = new IntersectionObserver(([entry]) => {
    formVisible = entry.isIntersecting;
    startArtwork();
  });
  function startArtwork() {
    if (!formVisible || !supportsMotion.matches) return;
    observer.disconnect();
    supportsMotion.removeEventListener("change", startArtwork);
    import("./sculpture.js")
      .then(({ animate }) => animate(el<HTMLCanvasElement>("form")))
      .catch(() => {
        /* Static artwork remains available. */
      });
  }
  supportsMotion.addEventListener("change", startArtwork);
  observer.observe(el("form"));
}
if (!inDirectory) watchCover();
async function load(path: string) {
  const response = await fetch("/data/" + path + ".json");
  if (!response.ok) throw Error("Missing directory data");
  return response.json();
}
Promise.all([load("resources"), load("categories")])
  .then(([rows, cats]) => {
    resources.push(...rows);
    categories.push(...cats);
    for (const r of resources) record.set(r.id, r);
    for (const id of saved) if (!record.has(id)) saved.delete(id);
    setup();
  })
  .catch((e) => {
    console.error(e);
    (inDirectory ? gallery : el("inventory")).innerHTML =
      '<span>The library could not load. <a href="./">Retry</a></span>';
  });
