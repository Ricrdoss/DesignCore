import { useCallback, useEffect, useState, type ReactNode } from "react";
import { CatalogProvider, useCatalog, usePanel } from "./catalog.js";
import { Detail } from "./Detail.js";
import { CloseButton, Dialog } from "./Dialog.js";
import { Icon } from "./icons.js";
import { LegalLinks } from "./LegalLinks.js";
import { CategoryLink, Menu } from "./Menu.js";
import { DirectoryProvider, useDirectory } from "./navigation.js";
import { Palette } from "./Palette.js";

function Wordmark() {
  return (
    <a href="/" className="brand">
      <span className="identity" aria-hidden="true" />
      DesignCore
    </a>
  );
}

function Header() {
  const { saved, setPanel, savePreference } = useCatalog();
  const { state } = useDirectory();
  const [dark, setDark] = useState(false);
  const [shortcut, setShortcut] = useState("Ctrl K");
  useEffect(() => {
    setDark(document.documentElement.dataset.theme === "dark");
    if (/Mac|iPhone|iPad/.test(navigator.platform)) setShortcut("⌘ K");
  }, []);
  const themeLabel = dark ? "Switch to light mode" : "Switch to dark mode";
  function changeTheme() {
    const theme = dark ? "light" : "dark";
    document.documentElement.dataset.theme = theme;
    setDark(!dark);
    savePreference("theme", theme);
  }
  const search = () => setPanel("search");
  return (
    <header className="header">
      <Wordmark />
      <div className="top-links">
        <a href="/directory/">Directory</a>
        <a className="stacks-link" href="/#stacks">
          Stacks
        </a>
        <button
          id="topics"
          aria-haspopup="dialog"
          onClick={() => setPanel("picker")}
        >
          Categories
          <Icon name="ChevronDown" />
        </button>
      </div>
      <div className="top-tools">
        <button
          className="search-bar"
          id="open-search"
          aria-haspopup="dialog"
          aria-keyshortcuts="Control+k Meta+k"
          onClick={search}
        >
          <Icon name="Search" />
          <span className="placeholder">
            {state.query || "Search resources"}
          </span>
          <kbd>{shortcut}</kbd>
        </button>
        <button
          className="icon mobile"
          id="mobile-search"
          aria-label="Search resources"
          onClick={search}
        >
          <Icon name="Search" />
        </button>
        <CategoryLink id="favorites" className="saved">
          <Icon name="Bookmark" />
          <span className="wide">Favorites</span>
          <span className="badge" hidden={!saved.size}>
            {saved.size || ""}
          </span>
        </CategoryLink>
        <button
          className="icon"
          id="theme"
          aria-label={themeLabel}
          title={themeLabel}
          onClick={changeTheme}
        >
          <Icon name={dark ? "Sun" : "Moon"} />
        </button>
        <button
          className="icon mobile"
          id="menu"
          aria-label="Browse categories"
          aria-haspopup="dialog"
          onClick={() => setPanel("categories")}
        >
          <Icon name="Menu" />
        </button>
      </div>
    </header>
  );
}

function Footer() {
  const { setPanel } = useCatalog();
  return (
    <>
      <footer>
        <Wordmark />
        <div className="foot-actions">
          <button data-info="about" onClick={() => setPanel("about")}>
            About
          </button>
          <button data-info="contribute" onClick={() => setPanel("contribute")}>
            Contribute
          </button>
          <a href="/llms.txt">Documentation</a>
          <a href="/credits.txt">Image credits</a>
        </div>
        <a className="to-top" href="#top" aria-label="Back to top">
          <Icon name="ArrowUp" />
        </a>
      </footer>
      <LegalLinks />
      <p className="attribution">
        Independent directory. No endorsement by the listed projects is implied.
        MDN is a trademark of Mozilla.org in the US and other countries.
        Wikimedia Commons is a trademark of the Wikimedia Foundation.
      </p>
    </>
  );
}

function Panels() {
  const panel = usePanel();
  const { record, setPanel } = useCatalog();
  const [searchRun, setSearchRun] = useState(0);
  const dismiss = useCallback(
    () => setPanel((current) => (current === panel ? null : current)),
    [panel, setPanel],
  );
  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== "k")
        return;
      event.preventDefault();
      const open = document.querySelector("dialog[open]");
      if (open) {
        if (open.id === "palette") setPanel(null);
        return;
      }
      const stalePalette = document.getElementById("palette") !== null;
      if (stalePalette) setSearchRun((count) => count + 1);
      setPanel((current) =>
        current === "search" && !stalePalette ? null : "search",
      );
    }
    document.addEventListener("keydown", shortcut);
    return () => document.removeEventListener("keydown", shortcut);
  }, [setPanel]);

  if (!panel || panel === "filters") return null;
  if (typeof panel === "object") {
    const resource = record.get(panel.detail);
    return resource ? <Detail resource={resource} onDismiss={dismiss} /> : null;
  }
  if (panel === "search")
    return <Palette key={searchRun} onDismiss={dismiss} />;
  if (panel === "categories" || panel === "picker")
    return <Menu picker={panel === "picker"} onDismiss={dismiss} />;

  const contribute = panel === "contribute";
  return (
    <Dialog id="info" aria-labelledby="info-title" onDismiss={dismiss}>
      <div className="dialog-heading">
        <h2 id="info-title">
          {contribute ? "Contribute a resource" : "About DesignCore"}
        </h2>
        <CloseButton onClick={dismiss} />
      </div>
      <div className="detail-body">
        <p>
          {contribute
            ? "Suggest a resource through the project repository. Include its official URL, a short description, a category and the source of any pricing or license details."
            : "DesignCore is a curated directory of tools, references and libraries for web designers and developers. Recommendations follow editorial choices. Favorites stay in this browser."}
        </p>
        <a
          className="control"
          href={contribute ? "/contributing.txt" : "/llms.txt"}
        >
          Read the guide <Icon name="BookOpen" />
        </a>
      </div>
    </Dialog>
  );
}

function Status() {
  const { status } = useCatalog();
  return (
    <div className="sr" id="status" role="status">
      {status}
    </div>
  );
}

export function Site({
  directory = false,
  children,
}: {
  directory?: boolean;
  children: ReactNode;
}) {
  return (
    <CatalogProvider>
      <DirectoryProvider inDirectory={directory}>
        {directory ? (
          <a className="skip" href="#directory">
            Skip to resources
          </a>
        ) : (
          <a className="skip" href="/directory/">
            Skip to directory
          </a>
        )}
        <Header />
        {children}
        {!directory && <Status />}
        <Footer />
        <Panels />
      </DirectoryProvider>
    </CatalogProvider>
  );
}
