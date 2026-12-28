import { memo } from "react";
import { useCatalog } from "./catalog.js";
import { Icon } from "./icons.js";
import type { Resource } from "./schema.js";

type ResourceProps = { resource: Resource };

// These three logos must link to their sources. Inside a button, use initials instead.
const linkedMarks = new Set(["framer", "framer-gallery", "commons"]);
export function Brand({
  resource: r,
  canLink = false,
}: ResourceProps & { canLink?: boolean }) {
  const needsLink = linkedMarks.has(r.id);
  if (!r.logo || (needsLink && !canLink))
    return (
      <span className="logo initials" aria-hidden="true">
        {r.name[0]}
      </span>
    );
  const image = (
    <img
      className="logo"
      src={r.logo}
      alt=""
      loading="lazy"
      width={26}
      height={26}
    />
  );
  return needsLink ? (
    <a
      className="brand-source"
      aria-label={"Visit " + r.name}
      href={r.website}
      target="_blank"
      rel="noopener noreferrer"
    >
      {image}
    </a>
  ) : (
    image
  );
}

export const Cover = memo(function Cover({
  resource: r,
  large = false,
}: ResourceProps & { large?: boolean }) {
  if (r.previewImage)
    return (
      <div className="cover">
        <img
          src={r.previewImage}
          width={780}
          height={406}
          alt={large ? r.name + " preview" : ""}
          decoding="async"
          loading={large ? undefined : "lazy"}
        />
      </div>
    );
  // Give each text cover a stable palette and an original line pattern.
  let seed = 0;
  for (const char of r.id) seed = (seed * 31 + char.charCodeAt(0)) >>> 0;
  const sweep = 12 + (seed % 56);
  const paths = Array.from(
    { length: 16 },
    (_, i) =>
      `M-8 ${sweep + i * 4} Q${28 + i * 4} ${24 + i * 2} ${64 + i * 6} -6 M${176 + i * 6} 174 Q${224 + i * 5} ${98 + i * 4} 328 ${76 + i * 5}`,
  ).join(" ");
  return (
    <div className={"cover fallback c" + (seed % 6)}>
      <svg
        className="line-art"
        aria-hidden="true"
        viewBox="0 0 320 166"
        preserveAspectRatio="none"
      >
        <path d={paths} fill="none" stroke="currentColor" strokeWidth=".85" />
      </svg>
      {r.logo && !linkedMarks.has(r.id) ? (
        <Brand resource={r} />
      ) : (
        <Icon name={r.categories[0]} />
      )}
      <span>{r.name}</span>
    </div>
  );
});

export function Favorite({
  resource: r,
  onToggle,
}: ResourceProps & { onToggle?: () => void }) {
  const { saved, toggleFavorite } = useCatalog();
  const active = saved.has(r.id);
  return (
    <button
      className="icon mark"
      data-save={r.id}
      aria-pressed={active}
      aria-label={"Favorite " + r.name}
      title={active ? "Remove from favorites" : "Add to favorites"}
      onClick={() => {
        onToggle?.();
        toggleFavorite(r.id);
      }}
    >
      <Icon name="Bookmark" />
    </button>
  );
}
