import { useRef } from "react";
import { pricingLabels, useCatalog } from "../catalog.js";
import { Icon } from "../icons.js";
import { useDirectory } from "../navigation.js";
import { FACETS, type FacetKey } from "./FilterDialog.js";

const SORT_OPTIONS = [
  { value: "recommended", label: "Recommended" },
  { value: "alphabetical", label: "Alphabetical" },
  { value: "recent", label: "Recently added" },
  { value: "relevance", label: "Relevance" },
] as const;

type ChipKey = "query" | "openSource" | FacetKey;

interface Chip {
  key: ChipKey;
  label: string;
}

export function Controls() {
  const { state, update } = useDirectory();
  const { setPanel } = useCatalog();
  const filtersButtonRef = useRef<HTMLButtonElement>(null);
  const chips: Chip[] = [];
  for (const key of FACETS) {
    const value = state[key];
    if (value)
      chips.push({
        key,
        label: key === "pricing" ? pricingLabels[value] : value,
      });
  }
  if (state.openSource) chips.push({ key: "openSource", label: "Open source" });
  const count = chips.length;
  if (state.query) chips.unshift({ key: "query", label: state.query });

  function handleRemoveChip(key: ChipKey) {
    if (key === "query")
      update({
        query: "",
        sort: state.category === "recent" ? "recent" : "recommended",
      });
    else if (key === "openSource") update({ openSource: false });
    else update({ [key]: "" });
    filtersButtonRef.current?.focus();
  }
  const sortLabel =
    SORT_OPTIONS.find((option) => option.value === state.sort)?.label ??
    "Recommended";

  return (
    <>
      <div className="controls">
        <button
          id="filters"
          ref={filtersButtonRef}
          type="button"
          className="control"
          onClick={() => setPanel("filters")}
        >
          <Icon name="SlidersHorizontal" />
          Filters
          <span id="filter-count" hidden={count === 0}>
            {count > 0 ? count : null}
          </span>
        </button>
        <button
          type="button"
          className="control category-shortcut"
          id="pick-category"
          onClick={() => setPanel("categories")}
        >
          Categories
        </button>
        <div className="right">
          <label id="sort-box" className="select">
            <span>
              <Icon name="ArrowDownWideNarrow" />
            </span>
            <span id="sort-text">{sortLabel}</span>
            <span>
              <Icon name="ChevronDown" />
            </span>
            <select
              id="sort"
              aria-label="Sort resources"
              value={state.sort}
              onChange={(event) => update({ sort: event.target.value })}
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
          <div className="view" role="group" aria-label="View">
            <button
              type="button"
              data-view="grid"
              aria-label="Grid view"
              aria-pressed={state.view === "grid"}
              title="Grid view"
              onClick={() => update({ view: "grid" }, false)}
            >
              <Icon name="LayoutGrid" />
            </button>
            <button
              type="button"
              data-view="list"
              aria-label="List view"
              aria-pressed={state.view === "list"}
              title="List view"
              onClick={() => update({ view: "list" }, false)}
            >
              <Icon name="List" />
            </button>
          </div>
        </div>
      </div>
      <div id="chips">
        {chips.map((chip) => (
          <button
            key={chip.key}
            type="button"
            data-remove={chip.key}
            onClick={() => handleRemoveChip(chip.key)}
          >
            {chip.label}
            <Icon name="X" />
          </button>
        ))}
      </div>
    </>
  );
}
