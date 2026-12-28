import { useLayoutEffect, useRef, useState } from "react";
import { pricingLabels, useCatalog } from "./catalog.js";
import { Dialog, CloseButton } from "./Dialog.js";
import { Icon } from "./icons.js";
import { Brand, Cover, Favorite } from "./Resource.js";
import type { Resource } from "./schema.js";

function externalLinks(r: Resource) {
  const links = new Map<string, string>();
  if (r.documentation) links.set(r.documentation, "Documentation");
  if (r.github) links.set(r.github, "GitHub");
  if (r.installation)
    links.set(
      r.installation,
      r.installation === r.documentation
        ? "Installation guide"
        : "Installation",
    );
  for (const { url, label } of r.additionalLinks)
    if (!links.has(url)) links.set(url, label);
  const main = links.get(r.website);
  links.delete(r.website);
  const label =
    main === "GitHub"
      ? "Visit GitHub"
      : main === "Documentation"
        ? "Visit documentation"
        : "Visit website";
  return { label, links };
}

function ExternalLink({
  href,
  label,
  primary = false,
}: {
  href: string;
  label: string;
  primary?: boolean;
}) {
  return (
    <a
      className={primary ? "primary" : undefined}
      href={href}
      target="_blank"
      rel="noopener noreferrer"
    >
      {label}
      <Icon name="ArrowUpRight" />
    </a>
  );
}

function Destinations({ resource: r }: { resource: Resource }) {
  const { label, links } = externalLinks(r);
  const [copy, setCopy] = useState<"copied" | "select" | null>(null);
  async function copyUrl() {
    try {
      await navigator.clipboard.writeText(r.website);
      setCopy("copied");
    } catch {
      setCopy("select");
    }
  }
  return (
    <>
      <div className="destinations">
        <ExternalLink href={r.website} label={label} primary />
        <button className="control" data-copy={r.id} onClick={copyUrl}>
          <Icon name="Copy" />
          Copy URL
        </button>
      </div>
      <div role="status" id="copy-status">
        {copy === "copied" && "URL copied"}
        {copy === "select" && (
          <input
            readOnly
            value={r.website}
            aria-label="Website URL"
            ref={(input) => input?.select()}
          />
        )}
      </div>
      {!!links.size && (
        <div className="extra">
          {Array.from(links, ([url, name]) => (
            <ExternalLink key={url} href={url} label={name} />
          ))}
        </div>
      )}
    </>
  );
}

export function Detail({
  resource: r,
  onDismiss,
}: {
  resource: Resource;
  onDismiss: () => void;
}) {
  const { category, record, openDetail } = useCatalog();
  const heading = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const node = heading.current!;
    node.closest("dialog")!.scrollTop = 0;
    node
      .querySelector<HTMLButtonElement>("[data-close]")!
      .focus({ preventScroll: true });
  }, [r.id]);
  const facts = [
    ["Best for", r.bestFor],
    ["Features", r.features.join(" · ")],
    ["Consider", r.limitations],
    ["Category", r.categories.map((id) => category(id).name).join(", ")],
    ["Subcategory", r.subcategory],
    ["Frameworks", r.frameworks.join(", ")],
    ["Pricing", pricingLabels[r.pricing]],
    ["License", r.license],
    ["Tags", r.tags.slice(0, 6).join(", ")],
  ];
  return (
    <Dialog id="detail" aria-labelledby="detail-title" onDismiss={onDismiss}>
      <div className="dialog-heading" ref={heading}>
        <Brand resource={r} canLink />
        <h2 id="detail-title">{r.name}</h2>
        <Favorite resource={r} />
        <CloseButton onClick={onDismiss} />
      </div>
      <div className="detail-body">
        <Cover resource={r} large />
        <p className="lede">{r.description}</p>
        <Destinations key={r.id} resource={r} />
        <p className="detail-text">{r.details}</p>
        <dl>
          {facts.map(
            ([key, value]) =>
              value && (
                <div key={key}>
                  <dt>{key}</dt>
                  <dd>{value}</dd>
                </div>
              ),
          )}
        </dl>
        {!!r.relatedResources.length && <h3>Related resources</h3>}
        {r.relatedResources.map((id) => {
          const resource = record.get(id)!;
          return (
            <button
              key={id}
              className="result"
              data-open={id}
              onClick={() => openDetail(id)}
            >
              <Brand resource={resource} />
              {resource.name}
              <Icon name="ChevronRight" />
            </button>
          );
        })}
        <a
          className="removal-link"
          href={"/content-removal/#resource=" + encodeURIComponent(r.id)}
        >
          Request a correction or removal
        </a>
      </div>
    </Dialog>
  );
}
