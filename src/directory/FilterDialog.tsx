import { useMemo, useState } from "react";
import { pricingLabels, useCatalog, usePanel } from "../catalog.js";
import { CloseButton, Dialog } from "../Dialog.js";
import { emptyFilters, useDirectory } from "../navigation.js";

export const FACETS = [
  "subcategory",
  "resourceType",
  "framework",
  "pricing",
] as const;

export type FacetKey = (typeof FACETS)[number];

const FACET_NAMES: Record<FacetKey, string> = {
  subcategory: "Subcategory",
  resourceType: "Type",
  framework: "Framework",
  pricing: "Pricing",
};

const FACET_ALL_LABELS: Record<FacetKey, string> = {
  subcategory: "All subcategories",
  resourceType: "All types",
  framework: "All frameworks",
  pricing: "All prices",
};

type FilterValues = typeof emptyFilters & { category: string };

function uniqueSorted(values: string[]) {
  return [...new Set(values)].sort();
}

export function FilterDialog() {
  const panel = usePanel();
  return panel === "filters" ? <FilterForm /> : null;
}

function FilterForm() {
  const { category, categories, resources, setPanel } = useCatalog();
  const { state, update } = useDirectory();
  const showCategory =
    state.category !== "favorites" && state.category !== "recent";
  const [draft, setDraft] = useState<FilterValues>({
    category: state.category,
    subcategory: state.subcategory,
    framework: state.framework,
    resourceType: state.resourceType,
    pricing: state.pricing,
    openSource: state.openSource,
  });
  const dismiss = () =>
    setPanel((current) => (current === "filters" ? null : current));
  const categoryChoices = [category("all"), ...categories];

  const facetOptions = useMemo<Record<FacetKey, string[]>>(
    () => ({
      subcategory: uniqueSorted(
        resources.map((resource) => resource.subcategory).filter(Boolean),
      ),
      resourceType: uniqueSorted(
        resources.map((resource) => resource.resourceType).filter(Boolean),
      ),
      framework: uniqueSorted(
        resources.flatMap((resource) => resource.frameworks),
      ),
      pricing: Object.keys(pricingLabels).filter((price) =>
        resources.some((resource) => resource.pricing === price),
      ),
    }),
    [resources],
  );

  function subcategories(id: string) {
    if (!showCategory || id === "all") return null;
    return new Set(
      resources
        .filter((r) => r.categories.includes(id))
        .map((r) => r.subcategory),
    );
  }
  const availableSubcategories = subcategories(draft.category);
  function handleCategoryChange(id: string) {
    const allowed = subcategories(id);
    setDraft({
      ...draft,
      category: id,
      subcategory:
        allowed && !allowed.has(draft.subcategory) ? "" : draft.subcategory,
    });
  }

  return (
    <Dialog id="filter-panel" aria-label="Filter resources" onDismiss={dismiss}>
      <form
        id="filter-form"
        onSubmit={(event) => {
          event.preventDefault();
          dismiss();
          update(draft);
        }}
        onReset={(event) => {
          event.preventDefault();
          setDraft({
            ...emptyFilters,
            category: showCategory ? "all" : state.category,
          });
        }}
      >
        <div className="dialog-heading">
          Filters
          <CloseButton label="Close filters" onClick={dismiss} />
        </div>
        <div id="filter-inputs">
          {showCategory && (
            <label>
              Category
              <select
                name="category"
                value={draft.category}
                onChange={(event) => handleCategoryChange(event.target.value)}
              >
                {categoryChoices.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          {FACETS.map((facet) => (
            <label key={facet}>
              {FACET_NAMES[facet]}
              <select
                name={facet}
                value={draft[facet]}
                onChange={(event) =>
                  setDraft({ ...draft, [facet]: event.target.value })
                }
              >
                <option value="">{FACET_ALL_LABELS[facet]}</option>
                {facetOptions[facet].map((optionValue) => (
                  <option
                    key={optionValue}
                    value={optionValue}
                    hidden={
                      facet === "subcategory" &&
                      availableSubcategories !== null &&
                      !availableSubcategories.has(optionValue)
                    }
                  >
                    {facet === "pricing"
                      ? (pricingLabels[optionValue] ?? optionValue)
                      : optionValue}
                  </option>
                ))}
              </select>
            </label>
          ))}
          <label>
            <input
              type="checkbox"
              name="openSource"
              checked={draft.openSource}
              onChange={(event) =>
                setDraft({ ...draft, openSource: event.target.checked })
              }
            />{" "}
            Open source only
          </label>
        </div>
        <div className="filter-actions">
          <button type="reset">Reset filters</button>
          <button type="submit" className="primary">
            Apply filters
          </button>
        </div>
      </form>
    </Dialog>
  );
}
