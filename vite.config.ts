import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import react from "@vitejs/plugin-react";
import { defineConfig, runnerImport } from "vite";

type Renderer = typeof import("./src/prerender.js");
let renderer: Promise<Renderer> | undefined;

export default defineConfig({
  appType: "mpa",
  plugins: [
    react(),
    {
      name: "designcore-private-review",
      apply: "serve",
      configureServer(server) {
        if (server.config.mode !== "localreview") return;
        const index = resolve(".work/archived-paths23.json");
        if (!existsSync(index))
          throw new Error(
            "No private media archive in this checkout. Use npm run dev.",
          );
        const archived = JSON.parse(readFileSync(index, "utf8"));
        server.middlewares.use((req, res, next) => {
          if (req.url?.split("?")[0] !== "/data/resources.json") return next();
          const rows = JSON.parse(
            readFileSync("public/data/resources.json", "utf8"),
          );
          res.writeHead(200, {
            "Content-Type": "application/json",
            "Cache-Control": "no-store",
          });
          res.end(
            JSON.stringify(
              rows.map((row: { id: string }) => ({
                ...row,
                ...archived[row.id],
              })),
            ),
          );
        });
      },
    },
    {
      name: "designcore-not-found",
      configureServer(server) {
        server.middlewares.use(async (req, res, next) => {
          if (!missingPage(req.url, req.headers.accept)) return next();
          const html = await server.transformIndexHtml(
            "/404.html",
            readFileSync("404.html", "utf8"),
          );
          res.writeHead(404, { "Content-Type": "text/html; charset=utf-8" });
          res.end(html);
        });
      },
      configurePreviewServer(server) {
        server.middlewares.use((req, res, next) => {
          if (!missingPage(req.url, req.headers.accept)) return next();
          res.writeHead(404, { "Content-Type": "text/html; charset=utf-8" });
          res.end(
            readFileSync(resolve(server.config.build.outDir, "404.html")),
          );
        });
      },
    },
    {
      name: "designcore-prerender",
      transformIndexHtml: {
        order: "pre",
        async handler(html, { server }) {
          if (!html.includes("<!-- react:")) return;
          // Use Vite's live module graph in dev and a single render module per build.
          const entry = resolve("src/prerender.tsx");
          const { renderPage } = server
            ? await server.ssrLoadModule(entry)
            : await (renderer ??= runnerImport<Renderer>(entry, {
                configFile: false,
              }).then(({ module }) => module));
          return html.replace(/<!-- react:([\w-]+) -->/, (_, page) =>
            renderPage(page),
          );
        },
      },
    },
  ],
  build: {
    rolldownOptions: {
      input: {
        home: resolve("index.html"),
        directory: resolve("directory/index.html"),
        removal: resolve("content-removal/index.html"),
        privacy: resolve("privacy/index.html"),
        terms: resolve("terms/index.html"),
        missing: resolve("404.html"),
      },
    },
  },
});

// Preview and development mirror Vercel's static 404 handling for page requests.
function missingPage(url = "/", accept = "") {
  const path = url.split("?")[0];
  if (
    !accept.includes("text/html") ||
    !path.startsWith("/") ||
    path.includes("..")
  )
    return false;
  if (
    [
      "/",
      "/index.html",
      ...["directory", "content-removal", "privacy", "terms"].flatMap(
        (page) => ["/" + page, "/" + page + "/", "/" + page + "/index.html"],
      ),
      "/404.html",
    ].includes(path)
  )
    return false;
  return (
    !existsSync("public" + path) &&
    !path.startsWith("/@") &&
    !path.startsWith("/assets/")
  );
}
