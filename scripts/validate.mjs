import { readFileSync, statSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { validateDirectory } from "../dist/src/schema.js";
import { approvedMedia } from "./approved-media.mjs";

const publicRoot = new URL("../public/", import.meta.url);

export function readDirectory() {
  const read = (file) =>
    JSON.parse(readFileSync(new URL(file, publicRoot), "utf8"));
  return validateDirectory(
    read("data/resources.json"),
    read("data/categories.json"),
  );
}

if (resolve(process.argv[1] ?? "") === fileURLToPath(import.meta.url)) {
  try {
    const { resources, categories } = readDirectory();
    approvedMedia(resources);
    for (const resource of resources) {
      for (const image of [resource.logo, resource.previewImage]) {
        if (
          image &&
          !statSync(new URL(image.slice(1), publicRoot), {
            throwIfNoEntry: false,
          })?.isFile()
        ) {
          throw new Error(
            "Missing local asset for " + resource.id + " — " + image,
          );
        }
      }
    }
    const empty = categories.filter(
      (c) => !resources.some((r) => r.categories.includes(c.id)),
    );
    if (empty.length)
      console.warn("Empty categories", empty.map((c) => c.id).join(", "));
    console.log(
      "Validated " +
        resources.length +
        " unique verified resources and " +
        categories.length +
        " categories.",
    );
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
