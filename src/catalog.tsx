import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from "react";
import type { Category, Resource } from "./schema.js";

export const pricingLabels: Record<string, string> = {
  free: "Free",
  freemium: "Freemium",
  paid: "Paid",
};

export const special: Category[] = [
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

type Panel =
  | "search"
  | "filters"
  | "categories"
  | "picker"
  | "about"
  | "contribute"
  | { detail: string }
  | null;
const ActivePanel = createContext<Panel>(null);
export const usePanel = () => useContext(ActivePanel);

interface Catalog {
  resources: Resource[];
  categories: Category[];
  record: Map<string, Resource>;
  category: (id: string) => Category;
  count: (id: string) => number;
  loading: boolean;
  error: boolean;
  saved: ReadonlySet<string>;
  status: string;
  clearStatus: () => void;
  savePreference: (key: string, value: string) => void;
  saveSelection: (ids: string[]) => void;
  toggleFavorite: (id: string) => void;
  openDetail: (id: string) => void;
  setPanel: Dispatch<SetStateAction<Panel>>;
}
const CatalogContext = createContext<Catalog | null>(null);

export function useCatalog() {
  const catalog = useContext(CatalogContext);
  if (!catalog) throw new Error("Missing CatalogProvider");
  return catalog;
}

async function load<T>(name: string, signal: AbortSignal): Promise<T[]> {
  const response = await fetch("/data/" + name + ".json", { signal });
  if (!response.ok) throw new Error("Missing directory data");
  const rows = await response.json();
  if (!Array.isArray(rows) || !rows.length)
    throw new Error("Empty directory data");
  return rows;
}

function readFavorites(record: Map<string, Resource>) {
  try {
    const ids: unknown = JSON.parse(
      localStorage.getItem("dc.favorites") ?? "[]",
    );
    if (Array.isArray(ids))
      return new Set<string>(ids.filter((id) => record.has(id)));
  } catch {
    // Ignore damaged data or inaccessible storage and keep in-memory changes.
  }
}

export function CatalogProvider({ children }: { children: ReactNode }) {
  const [panel, setPanel] = useState<Panel>(null);
  const [data, setData] = useState({
    resources: [] as Resource[],
    categories: [] as Category[],
    record: new Map<string, Resource>(),
    loading: true,
    error: false,
  });
  const [saved, setSaved] = useState(new Set<string>());
  const [status, setStatus] = useState("");
  const [warning, setWarning] = useState(false);
  const timer = useRef<number>(undefined);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    Promise.all([
      load<Resource>("resources", signal),
      load<Category>("categories", signal),
    ])
      .then(([resources, categories]) => {
        if (signal.aborted) return;
        const record = new Map(resources.map((r) => [r.id, r]));
        setSaved(readFavorites(record) ?? new Set());
        setData({
          resources,
          categories,
          record,
          loading: false,
          error: false,
        });
      })
      .catch(() => {
        if (!signal.aborted)
          setData((current) => ({ ...current, loading: false, error: true }));
      });
    return () => {
      controller.abort();
      clearTimeout(timer.current);
    };
  }, []);

  const { record } = data;
  const counts = useMemo(() => {
    const result = new Map<string, number>([["all", data.resources.length]]);
    for (const resource of data.resources) {
      for (const id of resource.categories)
        result.set(id, (result.get(id) ?? 0) + 1);
    }
    return result;
  }, [data.resources]);
  const category = useMemo(() => {
    const byId = new Map(
      [...special, ...data.categories].map((c) => [c.id, c]),
    );
    return (id: string) => byId.get(id) ?? special[0];
  }, [data.categories]);

  useEffect(() => {
    if (!record.size) return;
    function sync() {
      const current = readFavorites(record);
      if (current) {
        setSaved(current);
        setStatus("");
      }
    }
    function onShow(e: PageTransitionEvent) {
      if (e.persisted) sync();
    }
    function onStorage(e: StorageEvent) {
      if (e.key === "dc.favorites" || e.key === null) sync();
    }
    window.addEventListener("pageshow", onShow);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener("pageshow", onShow);
      window.removeEventListener("storage", onStorage);
    };
  }, [record]);

  const savePreference = useCallback((key: string, value: string) => {
    try {
      localStorage.setItem("dc." + key, value);
    } catch {
      setWarning(true);
      clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setWarning(false), 2200);
    }
  }, []);

  // The dialog selection changes independently of the catalog. Keep the list
  // mounted and stable while browsing related resources or typing in search.
  const value = useMemo<Catalog>(() => {
    function saveFavorites(next: Set<string>, message: string) {
      setSaved(next);
      savePreference("favorites", JSON.stringify([...next]));
      setStatus(message);
    }
    return {
      ...data,
      category,
      count: (id) => (id === "favorites" ? saved.size : (counts.get(id) ?? 0)),
      saved,
      status,
      savePreference,
      setPanel,
      clearStatus: () => setStatus(""),
      openDetail: (id) => setPanel({ detail: id }),
      saveSelection(ids) {
        saveFavorites(new Set([...saved, ...ids]), "Stack saved to favorites");
      },
      toggleFavorite(id) {
        const resource = record.get(id);
        if (!resource) return;
        const next = new Set(saved);
        const removed = next.delete(id);
        if (!removed) next.add(id);
        saveFavorites(next, resource.name + (removed ? " removed" : " saved"));
      },
    };
  }, [data, record, category, counts, saved, status, savePreference]);

  return (
    <CatalogContext value={value}>
      <ActivePanel value={panel}>{children}</ActivePanel>
      <div id="toast" role="status" hidden={!warning}>
        {warning && "Changes will only last for this visit."}
      </div>
    </CatalogContext>
  );
}

export function LoadError() {
  return (
    <span>
      The library could not load. <a href="./">Retry</a>
    </span>
  );
}
