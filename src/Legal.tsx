import { LegalLinks } from "./LegalLinks.js";
import { ContentRemovalContent } from "./legal/ContentRemovalContent.js";
import { PrivacyContent } from "./legal/PrivacyContent.js";
import { TermsContent } from "./legal/TermsContent.js";

export type LegalPage = "privacy" | "terms" | "content-removal";

export interface LegalProps {
  page: LegalPage;
}

export function Legal({ page }: LegalProps) {
  return (
    <>
      <a className="skip" href="#policy">
        Skip to content
      </a>
      <header className="header">
        <a href="/" className="brand">
          <span className="identity" aria-hidden="true" />
          DesignCore
        </a>
        <a href="/directory/">
          Directory <span aria-hidden="true">↗</span>
        </a>
      </header>
      <LegalLinks current={page} />
      <main id="policy" tabIndex={-1}>
        {page === "privacy" && <PrivacyContent />}
        {page === "terms" && <TermsContent />}
        {page === "content-removal" && <ContentRemovalContent />}
      </main>
      <footer>
        <a href="/">DesignCore</a>
        <a href="#top">Back to top ↑</a>
      </footer>
    </>
  );
}
