import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/client";
import { StdioClientTransport } from "@modelcontextprotocol/client/stdio";
import {
  canonical,
  validateDirectory,
  resourceSchema,
} from "../dist/src/schema.js";
import { searchResources } from "../dist/src/search.js";
import { readDirectory } from "../scripts/validate.mjs";
import { approvedMedia } from "../scripts/approved-media.mjs";
import { inspectLink, publicUrl } from "../scripts/directory-links.mjs";

const { resources, categories } = readDirectory();
const sample = resources.find((r) => r.id === "gsap");
const results = (options) => searchResources(resources, categories, options);

test("public assets match reviewed files, credits and digests", () => {
  const media = JSON.parse(
    readFileSync(
      new URL("../reports/public-media.json", import.meta.url),
      "utf8",
    ),
  );
  const { credits } = approvedMedia(resources, media);
  assert.equal(
    credits,
    readFileSync("public/credits.txt", "utf8").replaceAll("\r\n", "\n"),
  );
  const row = resources.find((r) => r.logo);
  const entry = media[row.id].logo;
  assert.throws(
    () => approvedMedia([{ ...row, logo: "/logos/other.webp" }], media),
    /Missing matching/,
  );
  entry.sha256 = "0".repeat(64);
  assert.throws(() => approvedMedia([row], media), /changed since review/);
});

test("verified resources have stable identifiers, HTTPS links and bounded local asset paths", () => {
  assert.equal(sample.id, "gsap");
  for (const change of [
    { id: "../secret" },
    { slug: "white space" },
    { features: [] },
    { installation: "javascript:alert(1)" },
    { website: "javascript:alert(1)" },
    { documentation: "http://docs.example.org" },
    { github: "invalid" },
    { github: "https://example.org/repo" },
    { website: "https://user:pass@docs.example.org/" },
    { logo: "/logos/../file.svg" },
    { previewImage: "https://example.org/stale.png" },
    { verificationStatus: "unverified" },
    { lastVerified: null },
    { pricing: "unconfirmed" },
    { categories: [] },
    { sources: [] },
  ]) {
    assert.equal(
      resourceSchema.safeParse({ ...sample, ...change }).success,
      false,
      JSON.stringify(change),
    );
  }
});

test("normalization detects duplicate URLs without erasing significant query values", () => {
  const base = "https://example.org/path?a=2&b=1";
  assert.equal(
    canonical("https://EXAMPLE.org/path/?b=1&utm_source=x&a=2#guide"),
    base,
  );
  assert.notEqual(
    canonical(base),
    canonical("https://example.org/path?a=1&b=1"),
  );
  const single = { ...sample, relatedResources: [], website: base };
  const other = {
    ...single,
    id: "other",
    slug: "other",
    name: "Other",
    website: "https://example.org/path/?a=2&b=1#demo",
  };
  assert.throws(
    () => validateDirectory([single, other], categories),
    /Duplicate website/,
  );
  assert.throws(
    () => validateDirectory([single, single], categories),
    /Duplicate resource ID/,
  );
});

test("categories and related resources must resolve uniquely", () => {
  const single = { ...sample, relatedResources: [] };
  assert.throws(
    () => validateDirectory([single], [...categories, categories[0]]),
    /Duplicate category ID/,
  );
  assert.throws(
    () =>
      validateDirectory(
        [single],
        [
          ...categories,
          { id: "favorites", name: "Bookmarks", description: "Reserved" },
        ],
      ),
    /Reserved category/,
  );
  for (const data of [
    { categories: ["missing-category"] },
    { categories: [...single.categories, single.categories[0]] },
    { relatedResources: ["unknown-resource"] },
    { relatedResources: [single.id] },
  ])
    assert.throws(() =>
      validateDirectory([{ ...single, ...data }], categories),
    );
});

test("site search finds names and honors secondary categories, types, pricing and open source filters", () => {
  assert.equal(results({ query: "GSAP", sort: "relevance" })[0]?.id, "gsap");
  assert.equal(results({ query: "framr" })[0]?.id, "framer");
  assert.ok(results({ query: "motiion" }).some((row) => row.id === "motion"));
  const framework = resources.flatMap((row) => row.frameworks)[0];
  assert.ok(framework);
  const supported = results({ framework });
  assert.ok(
    supported.length &&
      supported.every((row) => row.frameworks.includes(framework)),
  );
  const dates = results({ sort: "recent" }).map((row) => row.added);
  assert.deepEqual(dates, dates.toSorted().reverse());
  const multi = resources.find((row) => row.categories.length > 1);
  assert.ok(multi);
  assert.ok(
    results({ category: multi.categories[1] }).some(
      (row) => row.id === multi.id,
    ),
  );
  const priced = resources.find((row) => row.pricing !== "unknown");
  assert.ok(priced);
  const selected = results({
    pricing: priced.pricing,
    resourceType: priced.resourceType,
  });
  assert.ok(selected.some((row) => row.id === priced.id));
  assert.ok(
    selected.every(
      (row) =>
        row.pricing === priced.pricing &&
        row.resourceType === priced.resourceType,
    ),
  );
  const open = results({ openSource: true });
  assert.ok(open.length && open.every((row) => row.openSource === true));
  assert.deepEqual(
    results({ sort: "recommended" }).map((r) => r.id),
    resources.map((r) => r.id),
  );
});

test("link checker rejects unsafe and mixed destinations before any network request", async () => {
  for (const value of [
    "file:///tmp/x",
    "http://docs.example.org",
    "https://user@docs.example.org",
    "https://docs.example.org:8080",
    "https://localhost",
    "https://office.local",
    "https://[::1]",
    "https://127.0.0.1",
  ])
    assert.throws(() => publicUrl(value));
  const forbidden = () => assert.fail("unexpected request");
  await assert.rejects(
    inspectLink(
      { ...sample, website: "https://example.org/?token=x" },
      forbidden,
      forbidden,
    ),
    /query parameters/,
  );
  for (const address of [
    "127.0.0.1",
    "169.254.169.254",
    "192.168.0.1",
    "0.0.0.0",
    "::1",
    "100.64.0.42",
    "192.0.2.1",
  ]) {
    await assert.rejects(
      inspectLink(
        sample,
        async () => [{ address: "1.1.1.1" }, { address }],
        forbidden,
      ),
      /safe public/,
    );
  }
});

test("mocked checks make a single pinned request and report redirects or absent pages for review", async () => {
  for (const [code, expected] of [
    [200, "reachable"],
    [302, "redirect-review"],
    [403, "inconclusive"],
    [404, "possibly-missing"],
    [405, "inconclusive"],
    [410, "possibly-missing"],
    [429, "inconclusive"],
  ]) {
    let count = 0;
    const report = await inspectLink(
      sample,
      async () => [{ address: "1.1.1.1" }],
      async (url, address, signal) => {
        count++;
        assert.equal(url.href, new URL(sample.website).href);
        assert.equal(address, "1.1.1.1");
        assert.equal(signal.aborted, false);
        return code;
      },
    );
    assert.equal(report.result, expected);
    assert.equal(count, 1);
  }
});

test("official SDK over stdio reads the public site data from a different working directory", async (t) => {
  const client = new Client({ name: "designcore-test", version: "1.0.0" });
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: [fileURLToPath(new URL("../dist/mcp/directory.js", import.meta.url))],
    cwd: fileURLToPath(new URL(".", import.meta.url)),
  });
  t.after(() => client.close());
  await client.connect(transport);
  const call = async (name, args = {}) => {
    const result = await client.callTool({ name, arguments: args });
    assert.equal(
      result.structuredContent?.ok,
      true,
      result.content[0]?.text.slice(0, 200),
    );
    assert.deepEqual(
      result.structuredContent,
      JSON.parse(result.content[0].text),
    );
    return result.structuredContent;
  };

  await t.test("only five read-only, local tools are exposed", async () => {
    const listed = (await client.listTools()).tools;
    assert.deepEqual(listed.map((t) => t.name).sort(), [
      "get_related_resources",
      "get_resource",
      "list_categories",
      "recommend_resources",
      "search_resources",
    ]);
    for (const tool of listed) {
      assert.equal(tool.annotations.readOnlyHint, true);
      assert.equal(tool.annotations.openWorldHint, false);
      assert.equal(tool.annotations.destructiveHint, false);
    }
  });
  await t.test("category counts include secondary memberships", async () => {
    const listing = await call("list_categories");
    assert.equal(listing.total, categories.length);
    assert.equal(listing.items.length, Math.min(25, categories.length));
    for (const c of listing.items) {
      assert.equal(
        c.count,
        resources.filter((r) => r.categories.includes(c.id)).length,
      );
    }
  });
  await t.test("pagination and search order match the website", async () => {
    const options = { sort: "alphabetical" };
    const expected = results(options)
      .slice(0, 6)
      .map((r) => r.id);
    const first = await call("search_resources", { ...options, limit: 3 });
    assert.equal(first.nextOffset, 3);
    const second = await call("search_resources", {
      ...options,
      limit: 3,
      offset: first.nextOffset,
    });
    assert.deepEqual(
      [...first.items, ...second.items].map((r) => r.id),
      expected,
    );
    const hit = await call("search_resources", { query: "GSAP", limit: 1 });
    assert.equal(hit.items[0].id, "gsap");
  });
  await t.test("detail and related IDs match the public record", async () => {
    const row = resources.find((r) => r.relatedResources.length);
    const response = await call("get_resource", { id: row.id });
    assert.deepEqual(response.resource, row);
    const related = await call("get_related_resources", { id: row.id });
    assert.equal(related.total, row.relatedResources.length);
    assert.deepEqual(
      related.items.map((r) => r.id),
      row.relatedResources.slice(0, 8),
    );
  });
  await t.test(
    "cinematic requirements return verified relevant resources",
    async () => {
      const brief =
        "A cinematic website with scroll animations and interactive 3D";
      const plan = await call("recommend_resources", {
        query: brief,
        limit: 12,
      });
      assert.ok(
        plan.items.some((r) => ["gsap", "three", "motion"].includes(r.id)),
      );
      assert.ok(
        plan.items.every(
          (r) => r.verificationStatus === "verified" && r.website && r.bestFor,
        ),
      );
    },
  );
  await t.test(
    "missing data, traversal strings, unknown fields and excessive pages fail safely",
    async () => {
      const missing = await client.callTool({
        name: "get_resource",
        arguments: { id: "unknown-resource" },
      });
      assert.equal(missing.isError, true);
      assert.match(missing.structuredContent.error, /Unknown resource/);
      for (const [name, args] of [
        ["get_resource", { id: "../../.env" }],
        ["search_resources", { limit: 26 }],
        ["search_resources", { offset: -1 }],
        ["search_resources", { category: "unknown-category" }],
        ["recommend_resources", {}],
        ["search_resources", { query: "x".repeat(601) }],
        ["get_resource", { id: "gsap", file: "private" }],
      ]) {
        let refused;
        try {
          refused = (await client.callTool({ name, arguments: args })).isError;
        } catch (error) {
          refused = /invalid|parameter|argument/i.test(String(error));
        }
        assert.equal(refused, true, name + " " + JSON.stringify(args));
      }
      assert.equal(
        (await call("get_resource", { id: "gsap" })).resource.id,
        "gsap",
      );
    },
  );
});
