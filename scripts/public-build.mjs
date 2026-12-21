import { build } from "vite";
import { mkdtemp, cp, rm, writeFile, mkdir } from "node:fs/promises";
import { approvedMedia } from "./approved-media.mjs";
import { resolve, join } from "node:path";
import { tmpdir } from "node:os";
import { readDirectory } from "./validate.mjs";

const { resources, categories } = readDirectory();
const { files, credits } = approvedMedia(resources);
const stage = await mkdtemp(join(tmpdir(), "designcore-public-"));
try {
  // Start with an allowlist. Excluding media from HTML alone would leave the files accessible.
  const allowed = [
    "mark.svg",
    "robots.txt",
    "llms.txt",
    "contributing.txt",
    "licenses",
  ];
  for (let n = 0; n < 3; n++)
    allowed.push("fold-" + n + ".webp", "fold-" + n + "-small.webp");
  for (const name of allowed)
    await cp(resolve("public", name), join(stage, name), { recursive: true });
  await mkdir(join(stage, "data"));
  for (const name of files)
    await cp(resolve("public", name), join(stage, name));
  await writeFile(join(stage, "credits.txt"), credits);
  for (const [name, data] of Object.entries({
    resources,
    categories,
  })) {
    await writeFile(join(stage, "data", name + ".json"), JSON.stringify(data));
  }
  await build({ publicDir: stage, build: { outDir: "site-public" } });
  console.log(
    "Public build included",
    files.size,
    "reviewed media files for",
    resources.length,
    "resources.",
  );
} finally {
  await rm(stage, { recursive: true, force: true });
}
