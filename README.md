<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/wordmark-dark.png">
    <img src="docs/wordmark-light.png" width="270" alt="DesignCore">
  </picture>
</h1>

<p align="center">
  <strong>323&nbsp;curated resources</strong> in <strong>27&nbsp;categories</strong> for web designers and developers.
</p>

<p align="center">
  <a href="#quick-start">Quick start</a> &nbsp;·&nbsp;
  <a href="#explore-the-directory">Directory</a> &nbsp;·&nbsp;
  <a href="docs/mcp.md">MCP</a> &nbsp;·&nbsp;
  <a href="#content-removal-and-privacy">Content removal</a>
</p>

<p align="center">
  <a href="docs/films/introducing-designcore.mp4">
    <picture>
      <source media="(prefers-reduced-motion: reduce)" srcset="docs/films/introducing-designcore-poster.webp">
      <img width="100%" src="docs/films/introducing-designcore.webp" alt="Introducing DesignCore. An orange WebGL sculpture rotates beside the words Design, Development and Discovery, then settles into the home page.">
    </picture>
  </a>
</p>

## Quick start

From the repository root, use **Node.js 24** and npm. The site runs locally without an account, database or API keys.

```sh
npm ci
npm run dev
```

Open [the home page](http://localhost:5173/) or jump straight to [animation tools](http://localhost:5173/directory/?category=animation). If Vite chooses another port, use the address it prints.

## Work on the website

The site uses React 19, TypeScript and Vite. Each URL has an HTML entry with its own metadata. [The prerenderer](src/prerender.tsx) generates the page content from React components. [Client entries](src/entries/) hydrate the interactive pages. The terms and 404 pages are static.

The [home page](src/Home.tsx) and [directory](src/Directory.tsx) share [navigation and dialogs](src/Site.tsx) and [catalog data and favorites](src/catalog.tsx). The catalog loads from the two public JSON files after hydration.

Run `npm test` for TypeScript, catalog and MCP checks. Run `npm run build` to generate the public site, then `npm run check:release` and `npm run test:browser` to verify the output. The browser tests use locally installed Chrome.

## Explore the directory

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/directory-dark.webp">
  <img width="100%" src="docs/directory.webp" alt="The DesignCore directory with category counts, filters and cards for GSAP, Framer and Paper Shaders.">
</picture>

- **Find a tool.** Press <kbd>Ctrl</kbd> + <kbd>K</kbd> or <kbd>⌘</kbd> + <kbd>K</kbd> and try `scroll`. Filter by framework, price or open source status. The URL keeps your search term and category.
- **Plan a portfolio.** Open [Stacks](http://localhost:5173/#stacks) and save **Creative portfolio** to bookmark Astro, Fontsource, Three.js and GSAP together. Favorites stay in your browser.
- **Try a motion curve.** Switch from **Smooth** to **Overshoot** in the [Motion lab](http://localhost:5173/#motion). Replay the movement, then copy the CSS timing function into your project.

## Use the catalog in your own tools

The website and the [read-only MCP server](docs/mcp.md) share the same [search logic](src/search.ts). Connect a local MCP client over stdio to get recommendations from the catalog.

> Which open source tools would you pair for a portfolio with scroll animation and a 3D hero?

For direct access, read [resources.json](public/data/resources.json) and [categories.json](public/data/categories.json). Both files are available under `/data/` on the deployed site. The MCP server runs separately on your machine.

## Add a resource

Start with the [contribution guide](public/contributing.txt). Include an official link, a practical use case and sources for pricing and license claims. Leave image fields set to `null` until you have permission to publish the artwork. DesignCore generates a title cover automatically.

## Content removal and privacy

Email **<contact@ricrd.dev>** to request a correction, credit, removal or access to personal data. Include the resource name, affected URL or file path and the change you want. For a rights claim, explain your connection to the item and include a link to the original work or other supporting evidence. Keep private details out of public issues and pull requests.

On the website, open a resource and choose **Request a correction or removal** to prepare a draft in your email app. The footer links to **Content removal**, **Privacy policy** and **Terms of use**.

> [!NOTE]
> The [MIT license](LICENSE) covers original DesignCore code. Third-party artwork, trademarks, fonts and dependencies retain their own terms. See the [image credits](public/credits.txt), [notices](public/licenses/) and [media review](reports/media-rights.md).

<p align="center">
  <a href="#quick-start"><img src="public/mark.svg" width="36" alt="Back to quick start"></a>
</p>
