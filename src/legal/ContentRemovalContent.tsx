import { useEffect, useState } from "react";
import type { Resource } from "../schema.js";

const GENERIC_DRAFT_HREF =
  "mailto:contact@ricrd.dev?subject=DesignCore%20content%20request";
const RESOURCES_DATA_URL = "/data/resources.json";

interface MailDraft {
  href: string;
  selectedText: string;
}

type CatalogEntry = Pick<Resource, "id" | "name" | "website">;

function isCatalogEntry(value: unknown): value is CatalogEntry {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.id === "string" &&
    typeof candidate.name === "string" &&
    typeof candidate.website === "string"
  );
}

function getHashResourceId(): string | null {
  return new URLSearchParams(window.location.hash.slice(1)).get("resource");
}

function buildMailDraft(row: CatalogEntry): MailDraft {
  const label = `${row.name} (${row.id})`;
  const body = [
    `DesignCore listing — ${label}`,
    `Official website — ${row.website}`,
    "",
    "Affected content or file:",
    "Reason and supporting source:",
    "Requested change:",
  ].join("\r\n");

  return {
    href: `${GENERIC_DRAFT_HREF}${encodeURIComponent(` — ${label}`)}&body=${encodeURIComponent(body)}`,
    selectedText: `Selected resource · ${label}`,
  };
}

export function ContentRemovalContent() {
  const [draft, setDraft] = useState<MailDraft | null>(null);

  useEffect(() => {
    let active = true;
    let requestId = 0;

    async function prepareDraft() {
      const currentRequest = ++requestId;
      setDraft(null);

      const id = getHashResourceId();
      if (!id) return;

      try {
        // Only catalog data may enter the email. Never forward arbitrary URL text.
        const response = await fetch(RESOURCES_DATA_URL);
        if (!response.ok) return;
        const rows: unknown = await response.json();
        if (!Array.isArray(rows)) return;

        const row = rows.find(
          (item): item is CatalogEntry =>
            isCatalogEntry(item) && item.id === id,
        );
        if (
          !active ||
          currentRequest !== requestId ||
          !row ||
          getHashResourceId() !== id
        ) {
          return;
        }

        setDraft(buildMailDraft(row));
      } catch {
        // The email address and generic draft still work if the catalog is unavailable.
      }
    }

    function handleHashChange() {
      void prepareDraft();
    }

    void prepareDraft();
    window.addEventListener("hashchange", handleHashChange);
    return () => {
      active = false;
      window.removeEventListener("hashchange", handleHashChange);
    };
  }, []);

  return (
    <>
      <h1>
        Content removal<span>.</span>
      </h1>
      <p className="updated">
        Updated <time dateTime="2026-12-21">21 December 2026</time>
      </p>

      <p className="intro">
        Found a logo, preview, link or listing that needs to change? Email the
        maintainer to request a correction, credit or removal.
      </p>
      <div className="contact">
        <p id="resource" hidden={draft === null}>
          {draft ? draft.selectedText : ""}
        </p>
        <a
          className="primary"
          id="request"
          href={draft ? draft.href : GENERIC_DRAFT_HREF}
        >
          Draft email <span aria-hidden="true">↗</span>
        </a>
        <a href="mailto:contact@ricrd.dev">contact@ricrd.dev</a>
      </div>
      <p className="note">
        Review and send the draft in your email app. If it doesn’t open, write
        to the address above. Keep personal details and evidence out of public
        GitHub issues.
      </p>
      <h2>What to include</h2>
      <ol>
        <li>
          <strong>Identify the item.</strong> Share the DesignCore page,
          resource name, file path or repository link. For artwork, the{" "}
          <a href="/credits.txt">image credits</a> can help locate the file.
        </li>
        <li>
          <strong>Explain the concern.</strong> Describe what is wrong and how
          you are connected to the item. For a rights claim, identify the
          original work or mark, your authority to act and a source that
          supports the claim.
        </li>
        <li>
          <strong>Tell us what would resolve it.</strong> Specify what to
          remove, replace or correct and how we can reach you. Include only what
          is needed. Leave out identity documents and unrelated personal data.
        </li>
      </ol>
      <h2>How review works</h2>
      <p>
        The maintainer checks the listing, source and permissions, and may ask
        for clarification. Depending on the evidence, we may hide an asset
        during review, update its credit, correct the listing or remove it. You
        can reply with additional information if you disagree with the outcome.
      </p>
      <p>
        Changes can cover the live site and files maintained in the project.
        Older commits, downloaded copies, caches and independent forks may still
        contain earlier versions. For material hosted by a linked site, contact
        its operator directly.
      </p>
      <h2>Personal information</h2>
      <p>
        For access, correction or deletion of personal data, use the contact
        above. The <a href="/privacy/">privacy policy</a> explains how we handle
        your message and what rights may apply.
      </p>
    </>
  );
}
