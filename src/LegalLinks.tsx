const pages = {
  "content-removal": "Content removal",
  privacy: "Privacy policy",
  terms: "Terms of use",
};

export function LegalLinks({ current }: { current?: keyof typeof pages }) {
  return (
    <nav className="legal-links" aria-label="Legal">
      {Object.entries(pages).map(([slug, title]) => (
        <a
          key={slug}
          href={`/${slug}/`}
          aria-current={current === slug ? "page" : undefined}
        >
          {title}
        </a>
      ))}
    </nav>
  );
}
