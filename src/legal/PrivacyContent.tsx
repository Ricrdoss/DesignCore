import { useEffect, useState } from "react";

const STORAGE_KEYS = ["dc.favorites", "dc.theme", "dc.view"] as const;
const RESET_CONFIRM_MESSAGE =
  "Clear DesignCore favorites, theme and view on this device? This cannot be undone.";
const RESET_SUCCESS_MESSAGE =
  "DesignCore data cleared in this browser. Reload other open tabs to refresh their settings.";
const RESET_ERROR_MESSAGE =
  "Could not clear storage. Use your browser’s site data settings.";

export function PrivacyContent() {
  const [hydrated, setHydrated] = useState(false);
  const [status, setStatus] = useState("");

  useEffect(() => {
    setHydrated(true);
  }, []);

  function handleReset() {
    if (!window.confirm(RESET_CONFIRM_MESSAGE)) return;
    try {
      for (const key of STORAGE_KEYS) {
        localStorage.removeItem(key);
      }
      document.documentElement.dataset.theme = "light";
      setStatus(RESET_SUCCESS_MESSAGE);
    } catch {
      setStatus(RESET_ERROR_MESSAGE);
    }
  }

  return (
    <>
      <h1>
        Privacy policy<span>.</span>
      </h1>
      <p className="updated">
        Updated <time dateTime="2026-12-21">21 December 2026</time>
      </p>

      <p className="intro">
        You can browse DesignCore without an account. Search runs in your
        browser. The site code sets no advertising cookies and includes no
        third-party analytics.
      </p>
      <h2>Who handles your data</h2>
      <p>
        DesignCore is maintained by{" "}
        <a href="https://github.com/Ricrdoss" rel="noreferrer">
          Ricrdoss
        </a>
        . For privacy questions or requests about this site, email{" "}
        <a href="mailto:contact@ricrd.dev?subject=DesignCore%20privacy%20request">
          contact@ricrd.dev
        </a>
        . Independently hosted copies have their own operators.
      </p>
      <h2>On this device</h2>
      <p>
        When you save a resource or change a preference, the site uses local
        storage for favorite resource IDs, color theme and grid or list view.
        These settings stay in this browser until you change them or clear site
        data. They are not synced to a DesignCore account.
      </p>
      <div id="preferences" hidden={!hydrated}>
        <button type="button" className="reset" onClick={handleReset}>
          Clear favorites and preferences
        </button>
        <p className="note" role="status">
          {status}
        </p>
      </div>
      <p>
        Search terms and filters can appear in the page URL, browser history and
        links you share. Loading a URL or submitting the 404 search can send
        those terms to the host. Avoid searching for sensitive information.
      </p>
      <h2>Hosting and external sites</h2>
      <p>
        Vercel serves the website and may process your IP address, requested
        URL, browser information and request times for delivery, security and
        troubleshooting. Technical logs follow the host’s retention settings.
        See the{" "}
        <a href="https://vercel.com/legal/privacy-notice" rel="noreferrer">
          Vercel privacy notice
        </a>{" "}
        for its practices.
      </p>
      <p>
        Linked services apply their own privacy policies when you visit them.
        Contributions and issues in the public repository can remain visible in
        project history. See the{" "}
        <a
          href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement"
          rel="noreferrer"
        >
          GitHub privacy statement
        </a>
        . Providers may process information outside your country.
      </p>
      <h2>Catalog entries and email</h2>
      <p>
        Public project pages and contributor submissions may supply names,
        author credits and links shown in the directory. We keep those details
        while they serve the listing or a required attribution. To request a
        change, see <a href="/content-removal/">content removal</a>.
      </p>
      <p>
        Drafting an email does not submit a form to DesignCore. When you send
        it, the maintainer and email providers process the sender address,
        message and any attachments. We use these to verify, answer and document
        the request. We keep correspondence only as long as needed to resolve
        it, meet legal duties or handle related disputes.
      </p>
      <h2>Legal grounds and your rights</h2>
      <p>
        Where the GDPR applies, we rely on legitimate interests in running a
        secure site, maintaining an accurate directory, remembering your choices
        and responding to inquiries. We also process information when required
        to meet legal obligations.
      </p>
      <p>
        <strong>
          You may object to processing based on legitimate interests because of
          your particular situation.
        </strong>{" "}
        Depending on applicable law, you can also request access, correction,
        erasure, restriction or portability. Email the maintainer with enough
        information to locate the relevant data. We may need to verify your
        identity.
      </p>
      <p>
        Where the GDPR applies, the usual response period is one month. You can
        lodge a complaint with your local data protection authority. See the{" "}
        <a
          href="https://commission.europa.eu/law/law-topic/data-protection/information-business-and-organisations/dealing-requests-individuals_en"
          rel="noreferrer"
        >
          European Commission’s guidance on privacy requests
        </a>
        .
      </p>
    </>
  );
}
