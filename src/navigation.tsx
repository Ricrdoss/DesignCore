import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useCatalog } from "./catalog.js";

export const pageSize = 24;
export const emptyFilters = {
  resourceType: "",
  subcategory: "",
  framework: "",
  pricing: "",
  openSource: false,
};
const defaults = {
  ...emptyFilters,
  category: "all",
  query: "",
  sort: "recommended",
  limit: pageSize,
  view: "grid" as "grid" | "list",
  revision: 0,
};
type DirectoryState = typeof defaults;
type DirectoryActions = {
  inDirectory: boolean;
  state: DirectoryState;
  update: (patch: Partial<DirectoryState>, reset?: boolean) => void;
  navigate: (id: string, query?: string) => void;
};
const DirectoryContext = createContext<DirectoryActions | null>(null);
export function useDirectory() {
  const value = useContext(DirectoryContext);
  if (!value) throw new Error("Missing DirectoryProvider");
  return value;
}

function selection(category: string, query: string) {
  return {
    ...defaults,
    category,
    query,
    sort: query
      ? "relevance"
      : category === "recent"
        ? "recent"
        : "recommended",
  };
}

function fromLocation() {
  const params = new URLSearchParams(location.search);
  return selection(
    params.get("category") ?? "all",
    (params.get("q") ?? "").slice(0, 160),
  );
}

export function directoryUrl(category: string, query = "") {
  const params = new URLSearchParams();
  if (category !== "all") params.set("category", category);
  if (query) params.set("q", query);
  return "/directory/" + (params.size ? "?" + params : "");
}

export function DirectoryProvider({
  children,
  inDirectory,
}: {
  children: ReactNode;
  inDirectory: boolean;
}) {
  const { category, loading, savePreference, clearStatus, setPanel } =
    useCatalog();
  const [route, setRoute] = useState(defaults);
  const focusContent = useRef(false);
  const state = {
    ...route,
    category: loading ? route.category : category(route.category).id,
  };

  useEffect(() => {
    if (!inDirectory) return;
    const initial = fromLocation();
    try {
      if (localStorage.getItem("dc.view") === "list") initial.view = "list";
    } catch {
      // The grid works without access to browser storage.
    }
    setRoute(initial);
  }, [inDirectory]);

  useEffect(() => {
    if (!inDirectory) return;
    function restore() {
      setPanel(null);
      clearStatus();
      const next = fromLocation();
      setRoute((current) => ({
        ...next,
        view: current.view,
        revision: current.revision + 1,
      }));
    }
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, [inDirectory, clearStatus, setPanel]);

  useLayoutEffect(() => {
    if (!focusContent.current) return;
    focusContent.current = false;
    document.getElementById("content")?.focus({ preventScroll: true });
  }, [route]);

  function update(patch: Partial<DirectoryState>, reset = true) {
    const next = { ...state, ...patch };
    if (reset) {
      next.limit = defaults.limit;
      next.revision = state.revision + 1;
    }
    if (next.view !== state.view) savePreference("view", next.view);
    if (next.category !== state.category || next.query !== state.query) {
      history.pushState(null, "", directoryUrl(next.category, next.query));
    }
    clearStatus();
    setRoute(next);
  }
  function navigate(id: string, query = "") {
    setPanel(null);
    if (!inDirectory) {
      location.assign(directoryUrl(id, query));
      return;
    }
    focusContent.current = true;
    update({ ...selection(id, query), view: state.view });
  }

  return (
    <DirectoryContext value={{ inDirectory, state, update, navigate }}>
      {children}
    </DirectoryContext>
  );
}
