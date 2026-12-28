import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { LoadError, pricingLabels, special, useCatalog } from "./catalog.js";
import { Controls } from "./directory/Controls.js";
import { FilterDialog } from "./directory/FilterDialog.js";
import { Icon } from "./icons.js";
import { Rail } from "./Menu.js";
import { pageSize, useDirectory } from "./navigation.js";
import { Brand, Cover, Favorite } from "./Resource.js";
import { searchResources } from "./search.js";

function Empty() {
  const { saved } = useCatalog();
  const { state, navigate } = useDirectory();
  const emptyFavorites = state.category === "favorites" && !saved.size;
  return (
    <div className="empty">
      <Icon name={emptyFavorites ? "Bookmark" : "Search"} />
      <h2>{emptyFavorites ? "No favorites yet" : "No resources found"}</h2>
      <p>
        {emptyFavorites
          ? "Use the bookmark on any resource to save it here."
          : "Try a different search or remove a filter."}
      </p>
      <button
        type="button"
        className="control"
        data-reset=""
        onClick={() => navigate(emptyFavorites ? "all" : state.category)}
      >
        {emptyFavorites ? "Browse all resources" : "Clear search and filters"}
      </button>
    </div>
  );
}

export function Directory() {
  const {
    resources,
    categories,
    saved,
    category,
    loading,
    error,
    status,
    openDetail,
  } = useCatalog();
  const { state, update } = useDirectory();
  const directoryRef = useRef<HTMLElement>(null);
  const galleryRef = useRef<HTMLDivElement>(null);
  const focus = useRef<{ index: number; selector: string } | null>(null);

  const activeCategory = category(state.category);
  const title = state.query ? "Search results" : activeCategory.name;
  const subtitle = state.query
    ? `Matches for “${state.query}” in ${activeCategory.name.toLowerCase()}.`
    : activeCategory.description;

  const matches = useMemo(() => {
    if (loading || error) return [];
    const rows = searchResources(resources, categories, {
      query: state.query,
      category: special.some((c) => c.id === state.category)
        ? undefined
        : state.category,
      resourceType: state.resourceType,
      subcategory: state.subcategory,
      framework: state.framework,
      pricing: state.pricing,
      openSource: state.openSource || undefined,
      sort: state.sort,
    });
    return state.category === "favorites"
      ? rows.filter((resource) => saved.has(resource.id))
      : rows;
  }, [
    loading,
    error,
    resources,
    categories,
    saved,
    state.category,
    state.query,
    state.resourceType,
    state.subcategory,
    state.framework,
    state.pricing,
    state.openSource,
    state.sort,
  ]);

  const visible = matches.slice(0, state.limit);
  const remaining = matches.length - state.limit;

  const statusText =
    loading || error ? "" : status || `${matches.length} resources found`;

  useEffect(() => {
    if (loading || error) return;
    document.title = `${title} — DesignCore`;
  }, [title, loading, error]);

  useEffect(() => {
    if (!state.revision) return;
    directoryRef.current?.scrollIntoView({
      block: "start",
      behavior: "instant",
    });
    if (
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches &&
      typeof galleryRef.current?.animate === "function"
    ) {
      galleryRef.current.animate(
        [
          { opacity: 0.42, transform: "translateY(7px)" },
          { opacity: 1, transform: "translateY(0)" },
        ],
        { duration: 225, easing: "ease-out" },
      );
    }
  }, [state.revision]);

  // Restore keyboard focus after pagination or removal from Favorites.
  useLayoutEffect(() => {
    if (!focus.current) return;
    const { index, selector } = focus.current;
    focus.current = null;
    const gallery = galleryRef.current!;
    const item = gallery.children[Math.min(index, gallery.children.length - 1)];
    const target =
      item?.querySelector<HTMLElement>(selector) ??
      gallery.querySelector<HTMLElement>("[data-reset]");
    target?.focus({ preventScroll: selector === ".open" });
  }, [state.limit, saved]);

  function handleShowMore() {
    focus.current = { index: state.limit, selector: ".open" };
    update({ limit: state.limit + pageSize }, false);
  }

  function collection() {
    if (error) return <LoadError />;
    if (loading) return <p>Loading resources…</p>;
    if (!visible.length) return <Empty />;
    return visible.map((resource, index) => {
      const primaryCategoryId = resource.categories[0] ?? "all";
      const pricingLabel = pricingLabels[resource.pricing];
      return (
        <article key={resource.id} className="card">
          {state.view === "grid" && <Cover resource={resource} />}
          <div className="copy">
            <div className="card-line">
              <Brand resource={resource} canLink />
              <h3>
                <button
                  type="button"
                  className="open"
                  data-open={resource.id}
                  onClick={() => openDetail(resource.id)}
                >
                  {resource.name}
                </button>
              </h3>
              <Favorite
                resource={resource}
                onToggle={() => {
                  if (state.category === "favorites")
                    focus.current = { index, selector: ".mark" };
                }}
              />
            </div>
            <p>{resource.description}</p>
            <div className="meta">
              <span>
                <Icon name={primaryCategoryId} />
                {category(primaryCategoryId).name}
              </span>
              {pricingLabel ? <span>{pricingLabel}</span> : null}
            </div>
          </div>
        </article>
      );
    });
  }

  return (
    <>
      <main>
        <section
          id="directory"
          ref={directoryRef}
          tabIndex={-1}
          aria-labelledby="directory-title"
        >
          <aside id="rail">
            <Rail />
          </aside>
          <div id="content" tabIndex={-1}>
            <section className="intro">
              <div className="title-row">
                <h1 id="directory-title">{title}</h1>
                <span id="count">
                  {!loading && !error ? matches.length : null}
                </span>
              </div>
              <p id="subtitle">{subtitle}</p>
            </section>

            <Controls />
            <div className="sr" id="status" role="status">
              {statusText}
            </div>
            <div
              id="collection"
              ref={galleryRef}
              className={loading ? `${state.view} loading` : state.view}
              aria-label="Resources"
            >
              {collection()}
            </div>
            <button
              type="button"
              className="control"
              hidden={loading || error || remaining <= 0}
              id="more"
              onClick={handleShowMore}
            >
              {remaining > 0
                ? `Show ${Math.min(pageSize, remaining)} more resources`
                : "Show more"}
            </button>
          </div>
        </section>
      </main>

      <FilterDialog />
    </>
  );
}
