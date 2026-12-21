import { z } from "zod";

export const slug = z
  .string()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
  .max(100);
const text = z
  .string()
  .min(1)
  .refine((value) => value.trim() === value, "Use nonempty, trimmed text");
const https = z.url({ protocol: /^https$/ }).refine((value) => {
  const url = URL.parse(value);
  return !!url && !url.password && !url.username;
}, "Expected a public HTTPS link without credentials");
export const pricing = z.enum(["unknown", "free", "paid", "freemium"]);

export const categorySchema = z.strictObject({
  id: slug,
  name: text,
  description: text,
});
export const resourceSchema = z.strictObject({
  id: slug,
  slug,
  name: text,
  description: text,
  details: text,
  subcategory: text,
  features: z.array(text).min(1),
  limitations: text.nullable(),
  installation: https.nullable(),
  bestFor: text,
  categories: z.array(slug).min(1),
  resourceType: text,
  website: https,
  documentation: https.nullable(),
  github: https
    .refine(
      (value) => URL.parse(value)?.hostname === "github.com",
      "Expected a GitHub URL",
    )
    .nullable(),
  logo: z
    .string()
    .regex(
      /^\/logos\/(?:[a-z0-9_-]+\/)*[a-z0-9_.-]+\.(?:png|webp|svg|ico|avif|jpe?g)$/i,
    )
    .nullable(),
  previewImage: z
    .string()
    .regex(
      /^\/previews\/(?:[a-z0-9_-]+\/)*[a-z0-9_.-]+\.(?:png|webp|svg|avif|jpe?g)$/i,
    )
    .nullable(),
  tags: z.array(text),
  frameworks: z.array(text),
  pricing,
  openSource: z.boolean().nullable(),
  license: text.nullable(),
  relatedResources: z.array(slug),
  additionalLinks: z.array(z.strictObject({ label: text, url: https })),
  verificationStatus: z.literal("verified"),
  lastVerified: z.iso.date(),
  added: z.iso.date(),
  sources: z.array(https).min(1),
});
export type Resource = z.infer<typeof resourceSchema>;
export type Category = z.infer<typeof categorySchema>;

// Keep meaningful query parameters. Fragments and campaign labels do not identify separate products.
export function canonical(raw: string) {
  const url = new URL(raw);
  url.hash = "";
  for (const key of [...url.searchParams.keys()]) {
    if (/^(utm_|fbclid$|gclid$)/i.test(key)) url.searchParams.delete(key);
  }
  url.searchParams.sort();
  return url.origin + url.pathname.replace(/\/+$/, "") + url.search;
}

function unique(values: string[], label: string) {
  const seen = new Set<string>();
  for (const value of values) {
    if (seen.has(value)) throw new Error("Duplicate " + label + " — " + value);
    seen.add(value);
  }
  return seen;
}

export function validateDirectory(
  resourceData: unknown,
  categoryData: unknown,
) {
  const categories = z.array(categorySchema).min(1).parse(categoryData);
  const resources = z.array(resourceSchema).min(1).parse(resourceData);
  const categoryIds = unique(
    categories.map((c) => c.id),
    "category ID",
  );
  unique(
    categories.map((c) => c.name.toLowerCase()),
    "category name",
  );
  for (const id of ["all", "favorites", "recent"]) {
    if (categoryIds.has(id)) throw new Error("Reserved category ID — " + id);
  }
  const ids = unique(
    resources.map((r) => r.id),
    "resource ID",
  );
  unique(
    resources.map((r) => r.slug),
    "resource slug",
  );
  unique(
    resources.map((r) => canonical(r.website)),
    "website",
  );
  unique(
    resources.map((r) => r.name.toLowerCase()),
    "resource name",
  );
  for (const r of resources) {
    unique(r.categories, r.id + " category");
    unique(r.relatedResources, r.id + " relationship");
    unique(
      r.additionalLinks.map((link) => canonical(link.url)),
      r.id + " subpage",
    );
    for (const key of r.categories) {
      if (!categoryIds.has(key))
        throw new Error(r.id + " has an unknown category — " + key);
    }
    for (const key of r.relatedResources) {
      if (!ids.has(key) || key === r.id)
        throw new Error(r.id + " has an invalid relationship — " + key);
    }
  }
  return { resources, categories };
}
