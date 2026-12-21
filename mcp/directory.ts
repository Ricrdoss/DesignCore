import { readFileSync } from "node:fs";
import { McpServer } from "@modelcontextprotocol/server";
import { StdioServerTransport } from "@modelcontextprotocol/server/stdio";
import { z } from "zod";
import {
  pricing,
  slug,
  validateDirectory,
  type Resource,
} from "../src/schema.js";
import { searchResources } from "../src/search.js";

// Load the same fixed JSON files served by the site. Tool arguments are never file paths.
const { resources, categories } = validateDirectory(
  JSON.parse(
    readFileSync(
      new URL("../../public/data/resources.json", import.meta.url),
      "utf8",
    ),
  ),
  JSON.parse(
    readFileSync(
      new URL("../../public/data/categories.json", import.meta.url),
      "utf8",
    ),
  ),
);
const byId = new Map(resources.map((row) => [row.id, row]));
const categoryList = categories.map((category) => ({
  ...category,
  count: resources.filter((row) => row.categories.includes(category.id)).length,
}));
const server = new McpServer({ name: "designcore", version: "1.0.0" });
const query = z.string().trim().min(1).max(600);
const term = z.string().trim().min(1).max(100);
const limit = z.int().min(1).max(25);
const pagination = {
  limit: limit.default(8),
  offset: z.int().min(0).max(100000).default(0),
};
const filters = {
  ...pagination,
  category: slug
    .optional()
    .describe(
      "Category ID from list_categories. Includes secondary categories.",
    ),
  resourceType: term.optional(),
  subcategory: term.optional(),
  framework: term.optional(),
  pricing: pricing.optional(),
  openSource: z.boolean().optional(),
};
const search = z.strictObject({
  ...filters,
  query: query.optional(),
  sort: z
    .enum(["relevance", "recommended", "alphabetical", "recent"])
    .optional(),
});
const recommend = z.strictObject({
  ...filters,
  query: query.describe("Describe the project and required capabilities."),
});

type Page = { offset: number; limit: number };
function page<T>(all: T[], { offset, limit }: Page) {
  const end = offset + limit;
  return {
    total: all.length,
    offset,
    nextOffset: end < all.length ? end : null,
    items: all.slice(offset, end),
  };
}

class InputError extends Error {}
function get(id: string) {
  const row = byId.get(id);
  if (!row)
    throw new InputError(
      "Unknown resource ID. Use search_resources to find a resource.",
    );
  return row;
}
function summary(row: Resource) {
  const {
    id,
    name,
    description,
    categories,
    resourceType,
    subcategory,
    website,
    pricing,
    openSource,
    license,
    verificationStatus,
  } = row;
  return {
    id,
    name,
    description,
    categories,
    resourceType,
    subcategory,
    website,
    pricing,
    openSource,
    license,
    verificationStatus,
  };
}
function matches(options: z.output<typeof search>) {
  if (
    options.category &&
    options.category !== "all" &&
    !categories.some((c) => c.id === options.category)
  ) {
    throw new InputError(
      "Unknown category ID. Use list_categories for available IDs.",
    );
  }
  return searchResources(resources, categories, options);
}

function define<S extends z.ZodObject>(
  description: string,
  inputSchema: S,
  handler: (args: z.output<S>) => Record<string, unknown>,
) {
  return {
    description,
    inputSchema,
    run: (input: unknown) => handler(inputSchema.parse(input)),
  };
}

const tools = {
  list_categories: define(
    "List the public directory categories and their resource counts. Counts can overlap.",
    z.strictObject({ ...pagination, limit: limit.default(25) }),
    (input) => page(categoryList, input),
  ),
  search_resources: define(
    "Find verified resources by text, category, framework, type or pricing. Offsets start at zero.",
    search,
    (input) => page(matches(input).map(summary), input),
  ),
  get_resource: define(
    "Look up a resource by ID including its official links, license and verification sources.",
    z.strictObject({ id: slug }),
    (input) => ({ resource: get(input.id) }),
  ),
  get_related_resources: define(
    "Browse the curated related resources of an existing resource ID.",
    z.strictObject({ id: slug, ...pagination }),
    (input) =>
      page(
        get(input.id).relatedResources.map((id) => summary(get(id))),
        input,
      ),
  ),
  recommend_resources: define(
    "Rank verified candidates for a project brief. Review rights and compatibility before adoption.",
    recommend,
    (input) =>
      page(
        matches({ ...input, sort: "relevance" }).map((row) => ({
          ...summary(row),
          bestFor: row.bestFor,
          documentation: row.documentation,
        })),
        input,
      ),
  ),
};

for (const [name, tool] of Object.entries(tools)) {
  server.registerTool(
    name,
    {
      description: tool.description,
      inputSchema: tool.inputSchema,
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      },
    },
    async (input: unknown) => {
      let payload: Record<string, unknown>;
      try {
        payload = { ok: true, ...tool.run(input) };
      } catch (error) {
        payload = {
          ok: false,
          error:
            error instanceof InputError
              ? error.message
              : "Check the supplied parameters and try again.",
        };
      }
      return {
        isError: payload.ok !== true,
        structuredContent: payload,
        content: [{ type: "text" as const, text: JSON.stringify(payload) }],
      };
    },
  );
}
await server.connect(new StdioServerTransport());
