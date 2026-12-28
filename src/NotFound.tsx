export function NotFound() {
  return (
    <>
      <header>
        <a href="/">
          <img src="/mark.svg" width={38} height={32} alt="" />
          DesignCore
        </a>
        <a href="/directory/">
          Directory <span aria-hidden="true">↗</span>
        </a>
      </header>
      <main>
        <div className="code" aria-hidden="true">
          4<img src="/fold-1-small.webp" alt="" width={720} height={720} />4
        </div>
        <h1>
          Page not found<span>.</span>
        </h1>
        <p>The link may be out of date. Try searching the directory.</p>
        <form action="/directory/" method="get" role="search">
          <input
            type="search"
            aria-label="Search resources"
            name="q"
            placeholder="Search resources"
            maxLength={160}
          />
          <button type="submit">
            Search <span aria-hidden="true">→</span>
          </button>
        </form>
        <a href="/" className="home">
          Back to home
        </a>
      </main>
    </>
  );
}
