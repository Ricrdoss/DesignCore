import "@fontsource-variable/geist";
import type { Resource } from "./schema.js";

for (const link of document.querySelectorAll<HTMLAnchorElement>(
  ".legal-links a",
)) {
  if (
    link.pathname === location.pathname.replace(/(?:\/index\.html|\/)?$/, "/")
  )
    link.setAttribute("aria-current", "page");
}

const preferences = document.querySelector<HTMLElement>("#preferences");
if (preferences) {
  preferences.hidden = false;
  preferences.querySelector("button")!.addEventListener("click", () => {
    if (
      !confirm(
        "Clear DesignCore favorites, theme and view on this device? This cannot be undone.",
      )
    )
      return;
    const status = preferences.querySelector<HTMLElement>('[role="status"]')!;
    try {
      for (const key of ["dc.favorites", "dc.theme", "dc.view"])
        localStorage.removeItem(key);
      document.documentElement.dataset.theme = "light";
      status.textContent =
        "DesignCore data cleared in this browser. Reload other open tabs to refresh their settings.";
    } catch {
      status.textContent =
        "Could not clear storage. Use your browser’s site data settings.";
    }
  });
}

const request = document.querySelector<HTMLAnchorElement>("#request");
if (request) {
  const resource = document.getElementById("resource")!;
  const fallback = request.href;
  async function prepareDraft(link: HTMLAnchorElement) {
    link.href = fallback;
    resource.hidden = true;
    const id = new URLSearchParams(location.hash.slice(1)).get("resource");
    if (!id) return;
    try {
      // Only catalog data may enter the email. Never forward arbitrary URL text.
      const response = await fetch("/data/resources.json");
      if (!response.ok) return;
      const rows: Resource[] = await response.json();
      const row = rows.find((item) => item.id === id);
      if (
        !row ||
        new URLSearchParams(location.hash.slice(1)).get("resource") !== id
      )
        return;
      const label = row.name + " (" + row.id + ")";
      const body = [
        "DesignCore listing — " + label,
        "Official website — " + row.website,
        "",
        "Affected content or file:",
        "Reason and supporting source:",
        "Requested change:",
      ].join("\r\n");
      link.href =
        fallback +
        encodeURIComponent(" — " + label) +
        "&body=" +
        encodeURIComponent(body);
      resource.textContent = "Selected resource · " + label;
      resource.hidden = false;
    } catch {
      // The email address and generic draft still work if the catalog is unavailable.
    }
  }
  void prepareDraft(request);
  window.addEventListener("hashchange", () => void prepareDraft(request));
}
