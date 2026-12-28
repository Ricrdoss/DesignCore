import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { useCatalog } from "./catalog.js";
import { Dialog, CloseButton } from "./Dialog.js";
import { Icon } from "./icons.js";
import { useDirectory } from "./navigation.js";
import { Brand } from "./Resource.js";
import { searchResources } from "./search.js";

export function Palette({ onDismiss }: { onDismiss: () => void }) {
  const { resources, categories, category, openDetail } = useCatalog();
  const { state, navigate } = useDirectory();
  const [text, setText] = useState(state.query);
  const [active, setActive] = useState(-1);
  const input = useRef<HTMLInputElement>(null);
  const query = text.trim();
  const matches = useMemo(
    () => searchResources(resources, categories, { query }),
    [resources, categories, query],
  );
  const options = matches.slice(0, 8);
  const fullResults = () => navigate("all", query);

  useLayoutEffect(() => input.current?.select(), []);
  useLayoutEffect(() => {
    if (active >= 0)
      document
        .getElementById("match-" + active)
        ?.scrollIntoView({ block: "nearest" });
  }, [active]);

  return (
    <Dialog id="palette" aria-label="Search resources" onDismiss={onDismiss}>
      <form
        id="search-form"
        onSubmit={(event) => {
          event.preventDefault();
          if (active !== -1) openDetail(options[active].id);
          else fullResults();
        }}
      >
        <Icon name="Search" />
        <input
          ref={input}
          id="query"
          type="search"
          role="combobox"
          aria-controls="matches"
          aria-autocomplete="list"
          aria-expanded="true"
          aria-label="Search resources"
          aria-activedescendant={active < 0 ? undefined : "match-" + active}
          placeholder="Search resources, categories, tags…"
          autoComplete="off"
          maxLength={160}
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            setActive(-1);
          }}
          onKeyDown={(event) => {
            if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
            event.preventDefault();
            if (!options.length) return;
            const step = event.key === "ArrowDown" ? 1 : -1;
            const start = active === -1 && step < 0 ? 0 : active;
            setActive((start + step + options.length) % options.length);
          }}
        />
        <CloseButton label="Close search" onClick={onDismiss} />
      </form>
      <div id="match-count" role="status">
        {query ? matches.length + " results" : "Recommended resources"}
      </div>
      <div id="matches" role="listbox" aria-label="Matching resources">
        {options.length ? (
          options.map((r, index) => (
            <div
              className="result"
              key={r.id}
              role="option"
              aria-selected={active === index}
              id={"match-" + index}
              data-open={r.id}
              onClick={() => openDetail(r.id)}
            >
              <Brand resource={r} />
              {r.name}
              <small>{category(r.categories[0]).name}</small>
            </div>
          ))
        ) : (
          <p>Try a shorter name or another keyword.</p>
        )}
      </div>
      <button id="all-results" onClick={fullResults}>
        {query ? "View all results" : "Browse all resources"}
        <Icon name="ArrowUpRight" />
      </button>
    </Dialog>
  );
}
