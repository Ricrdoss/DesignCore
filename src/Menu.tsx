import { memo, useEffect, type ReactNode } from "react";
import { special, useCatalog, usePanel } from "./catalog.js";
import { Dialog, CloseButton } from "./Dialog.js";
import { Icon } from "./icons.js";
import { directoryUrl, useDirectory } from "./navigation.js";
import type { Category } from "./schema.js";

export function CategoryLink({
  id,
  children,
  className,
}: {
  id: string;
  children: ReactNode;
  className?: string;
}) {
  const { inDirectory, state, navigate } = useDirectory();
  const { setPanel } = useCatalog();
  return (
    <a
      href={directoryUrl(id)}
      className={className}
      data-category={id}
      aria-current={inDirectory && state.category === id ? "page" : undefined}
      onClick={(event) => {
        if (
          event.ctrlKey ||
          event.metaKey ||
          event.shiftKey ||
          event.altKey ||
          event.button !== 0
        )
          return;
        if (inDirectory) {
          event.preventDefault();
          navigate(id);
        } else setPanel(null);
      }}
    >
      {children}
    </a>
  );
}

function Links({ items }: { items: Category[] }) {
  const { count } = useCatalog();
  return items.map(({ id, name }) => {
    return (
      <CategoryLink key={id} id={id}>
        <Icon name={id} />
        <span>{name}</span>
        <small>{count(id) || ""}</small>
      </CategoryLink>
    );
  });
}

const Library = memo(function Library() {
  const { categories } = useCatalog();
  return (
    <nav aria-label="Library" id="nav">
      <Links items={special} />
      <div className="rule" />
      <h2>Categories</h2>
      <Links items={categories} />
    </nav>
  );
});

export function Rail() {
  const panel = usePanel();
  return panel === "categories" ? null : <Library />;
}

export function Menu({
  picker,
  onDismiss,
}: {
  picker: boolean;
  onDismiss: () => void;
}) {
  const { categories } = useCatalog();
  useEffect(() => {
    if (picker) return;
    const wide = matchMedia("(min-width: 1031px)");
    const closeOnResize = () => {
      if (wide.matches) onDismiss();
    };
    wide.addEventListener("change", closeOnResize);
    return () => wide.removeEventListener("change", closeOnResize);
  }, [picker, onDismiss]);

  if (picker)
    return (
      <Dialog id="picker" aria-labelledby="picker-title" onDismiss={onDismiss}>
        <div className="dialog-heading">
          <h2 id="picker-title">Browse categories</h2>
          <CloseButton label="Close categories" onClick={onDismiss} />
        </div>
        <div id="topic-list">
          <Links items={categories} />
        </div>
      </Dialog>
    );

  return (
    <Dialog id="categories" aria-label="Categories" onDismiss={onDismiss}>
      <div className="dialog-heading">
        Browse
        <CloseButton label="Close navigation" onClick={onDismiss} />
      </div>
      <Library />
    </Dialog>
  );
}
