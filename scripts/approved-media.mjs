import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

export function approvedMedia(
  resources,
  manifest = JSON.parse(readFileSync("reports/public-media.json", "utf8")),
) {
  const files = new Set();
  const credits = [
    "DesignCore | Image credits",
    "Project names and marks identify the resources listed. No endorsement is implied.",
    "Paths starting with / are relative to the root of this website.",
    "Examples are original demonstrations. See each entry for third-party components.",
  ];
  const used = new Set();
  for (const resource of resources) {
    for (const [field, folder] of Object.entries({
      logo: "logos",
      previewImage: "previews",
    })) {
      const path = resource[field];
      if (!path) continue;
      const key = resource.id + "." + field;
      const record = manifest[resource.id]?.[field];
      assert(
        record && record.file === path,
        "Missing matching media approval for " + key,
      );
      assert(
        path.startsWith("/" + folder + "/editorial/") &&
          /^\/(logos|previews)\/editorial\/[a-z0-9_-]+\.(webp|ico)$/.test(path),
        "Unexpected media path for " + key,
      );
      assert(
        ["example", "replacement", "existing"].includes(record.kind) &&
          record.credit.trim(),
        "Missing credit for " + key,
      );
      assert.equal(new URL(record.origin).protocol, "https:");
      if (/^\/licenses\/[a-z0-9-]+\.txt$/.test(record.terms)) {
        assert(readFileSync("public" + record.terms, "utf8").trim());
      } else {
        assert.equal(new URL(record.terms).protocol, "https:");
      }
      const file = path.slice(1);
      const digest = createHash("sha256")
        .update(readFileSync(resolve("public", file)))
        .digest("hex");
      assert.equal(
        digest,
        record.sha256,
        "Media changed since review for " + key,
      );
      files.add(file);
      used.add(key);
      credits.push(
        "",
        resource.name +
          " | " +
          (field === "logo" ? "Logo" : "Preview") +
          " | " +
          path,
        record.credit,
        "Source  " + record.origin,
        "Terms   " + record.terms,
      );
    }
  }
  for (const [id, fields] of Object.entries(manifest)) {
    for (const key of Object.keys(fields))
      assert(
        used.has(id + "." + key),
        "Unused media approval for " + id + "." + key,
      );
  }
  return { files, credits: credits.join("\n") + "\n" };
}
