import { readFileSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
import { approvedMedia } from "./approved-media.mjs";
const read = (path) => JSON.parse(readFileSync(path + ".json", "utf8"));
const resources = read("public/data/resources");
const sources = read("reports/media");
const published = read("reports/public-media");
const { credits } = approvedMedia(resources, published);
const reviews = ["a", "b", "c", "extra"].map((name) =>
  read("reports/review-" + name),
);
const audit = {
  logo: read("reports/brand-guidance"),
  previewImage: read("reports/preview-guidance"),
};
const columns = [
  "id",
  "name",
  "asset",
  "originalURL",
  "previousStatus",
  "status",
  "policy",
  "review",
  "publicBuild",
  "publicFile",
  "publicOrigin",
  "publicTerms",
];
const rows = [columns];
const allowed = ["conditional", "restricted", "permission", "unverified"];
for (const [key, policies] of Object.entries(audit)) {
  const counts = Object.fromEntries([...allowed, "missing"].map((s) => [s, 0]));
  const updated = { ...policies };
  for (const review of reviews)
    for (const [id, pair] of Object.entries(review)) {
      if (pair[key] && (!updated[id] || updated[id].status === "unverified"))
        updated[id] = pair[key];
    }
  for (const [id, p] of Object.entries(updated)) {
    assert(
      resources.some((r) => r.id === id),
      "Unexpected policy id " + id,
    );
    assert(
      allowed.includes(p.status) &&
        p.note.trim() &&
        new URL(p.source).protocol === "https:",
      "Invalid policy for " + id,
    );
  }
  for (const r of resources) {
    const selected = published[r.id]?.[key];
    const source = sources[r.id]?.[key === "logo" ? "icon" : "preview"];
    if (source)
      assert(
        source && new URL(source).protocol === "https:",
        "Invalid source for " + r.id,
      );
    const p = updated[r.id];
    const previous = source
      ? (policies[r.id]?.status ?? "unverified")
      : "missing";
    const status = source ? (p?.status ?? "unverified") : "missing";
    const note = source
      ? (p?.note ??
        "Source recorded. Asset-specific permission has not been established. Review the exact file with its rightsholder.")
      : key === "logo"
        ? "No archived logo. See remaining-logos.md for the original gaps."
        : "No archived preview.";
    counts[status]++;
    rows.push([
      r.id,
      r.name,
      key,
      source ?? "",
      previous,
      status,
      p?.source ?? "",
      note,
      selected?.kind ?? "excluded",
      selected?.file ?? "",
      selected?.origin ?? "",
      selected?.terms ?? "",
    ]);
  }
  console.log(key, counts, "Guidance rows", Object.keys(updated).length);
}
writeFileSync("public/credits.txt", credits);
// Quote every value and neutralize spreadsheet formulas in contributed resource names.
const field = (s) =>
  '"' + (/^[=+@-]/.test(s) ? "'" : "") + s.replaceAll('"', '""') + '"';
writeFileSync(
  "reports/media-rights.csv",
  "\ufeff" + rows.map((row) => row.map(field).join(",")).join("\r\n") + "\r\n",
);
