# DesignCore verification

The [home page](../docs/cover.webp) and [directory](../docs/directory.webp) have separate HTML entry points. Both use a shared header and footer. A [third entry point](../404.html) provides a search form for unknown URLs.

## Local checks

| Command | Coverage |
| --- | --- |
| `npm test` | TypeScript, catalog integrity, media digests, search, link validation and read-only MCP tools |
| `npm run media:audit` | Rebuild [the media inventory](media-rights.csv) and [credits](../public/credits.txt) from recorded evidence |
| `npm run build` | Stage selected files, compile all three pages and write `site-public/` |
| `npm run test:browser` | Chrome navigation, history, categories, mobile layout, accessibility checks, saved stacks, theme, resource links, image decoding and recovery from 404 |
| `npm run measure` | Sample local Chrome web vitals after a build |

The local test run passed 14 Node tests and 14 browser tests, including their parent suites. The 404 test navigates to a missing nested path at a viewport width of 320 pixels, verifies the response status and searches for GSAP. The browser checks use the built site and an installed Chrome browser. Automated accessibility checks cover selected states only.

Collect fresh Lighthouse measurements on the deployed preview before drawing conclusions about production performance.

## Release checks

Review the [image conditions](media-rights.md) for the intended use. Verify the Git selection and deploy only `site-public/`. An independent review of the target hosting configuration should include a direct visit to `/directory/`, an unknown path returning HTTP 404, and a request for `/credits.txt`. Local preview tests do not verify a hosted deployment.
