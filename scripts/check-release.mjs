import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync, lstatSync } from "node:fs";
import { join } from "node:path";
import { approvedMedia } from "./approved-media.mjs";
import { readDirectory } from "./validate.mjs";

// Check the source checkout separately from the Vercel artifact. Local media
// may exist on disk even when Git and the public build correctly exclude it.
const read = (file) => readFileSync(file, "utf8");
const { resources, categories } = readDirectory();
const { files, credits } = approvedMedia(resources);
const source = new Set(
  execFileSync(
    "git",
    ["ls-files", "--cached", "--others", "--exclude-standard", "-z"],
    {
      encoding: "utf8",
    },
  )
    .split("\0")
    .filter(Boolean),
);
const local =
  /(^|\/)(?:\.env[^/]*|\.npmrc|\.work|\.vercel|node_modules|site-public|site|dist|coverage|[^/]+\.(?:pem|key|log|zip))(?:\/|$)|^reports\/films\//i;
for (const path of source) {
  assert(!local.test(path), "Local file selected for Git: " + path);
  if (/^public\/(logos|previews)\//i.test(path)) {
    assert(files.has(path.slice(7)), "Unreviewed source image: " + path);
  }
}
for (const name of [
  "LICENSE",
  "README.md",
  "vercel.json",
  "package-lock.json",
  "reports/public-media.json",
])
  assert(source.has(name), "Missing release file: " + name);
for (const [, target] of read("README.md").matchAll(
  /(?:\]\(|(?:href|src|srcset)=")([^")\s]+)/g,
)) {
  if (!/^(?:#|https?:)/.test(target)) {
    const path = target.split("#")[0];
    assert(
      source.has(path) ||
        (path.endsWith("/") &&
          [...source].some((item) => item.startsWith(path))),
      "README target missing from Git: " + path,
    );
  }
}

const config = JSON.parse(read("vercel.json"));
assert.equal(config.outputDirectory, "site-public");
const root = config.outputDirectory;
const output = new Set();
function walk(dir) {
  for (const entry of readdirSync(join(root, dir), { withFileTypes: true })) {
    const path = dir + entry.name;
    if (entry.isDirectory()) walk(path + "/");
    else {
      assert(entry.isFile(), "Unexpected link in output: " + path);
      output.add(path);
    }
  }
}
walk("");
const required = new Set([
  "index.html",
  "directory/index.html",
  "content-removal/index.html",
  "privacy/index.html",
  "terms/index.html",
  "404.html",
  "mark.svg",
  "robots.txt",
  "credits.txt",
  "llms.txt",
  "contributing.txt",
  "data/resources.json",
  "data/categories.json",
  ...files,
  ...[0, 1, 2].flatMap((i) => [
    "fold-" + i + ".webp",
    "fold-" + i + "-small.webp",
  ]),
  ...[...source]
    .filter((p) => /^public\/licenses\/[^/]+\.txt$/.test(p))
    .map((p) => p.slice(7)),
]);
for (const path of output)
  assert(
    required.has(path) || /^assets\/[\w.-]+\.(css|js|woff2)$/.test(path),
    "Unexpected public file: " + path,
  );
for (const path of required) {
  assert(
    output.has(path) && lstatSync(join(root, path)).size,
    "Missing or empty output: " + path,
  );
  if (path.endsWith(".html")) {
    const html = read(join(root, path));
    assert(
      html.includes("<main") &&
        html.includes("<h1") &&
        !html.includes("<!-- react:") &&
        !html.includes('"/src/'),
      "Uncompiled HTML: " + path,
    );
    for (const [, asset] of html.matchAll(/(?:src|href)="\/(assets\/[^"]+)"/g))
      assert(output.has(asset), "Broken build reference: " + asset);
  } else {
    const original = "public/" + path;
    assert(source.has(original), "Missing public input in Git: " + original);
    if (files.has(path))
      assert(
        readFileSync(original).equals(readFileSync(join(root, path))),
        "Altered output: " + path,
      );
  }
}
assert.deepEqual(
  JSON.parse(read(join(root, "data/resources.json"))),
  resources,
);
assert.deepEqual(
  JSON.parse(read(join(root, "data/categories.json"))),
  categories,
);
assert.equal(read(join(root, "credits.txt")), credits);
console.log(
  "Verified",
  source.size,
  "source files,",
  output.size,
  "static files and",
  files.size,
  "reviewed media files.",
);
