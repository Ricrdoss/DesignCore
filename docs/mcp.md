# DesignCore for MCP clients

Run `npm run validate` after installing dependencies. Add the following entry to a client that supports stdio, replacing the example path with the absolute path to this checkout. Use forward slashes in Windows JSON paths.

```json
{
  "mcpServers": {
    "designcore": {
      "command": "node",
      "args": ["/absolute/path/DesignCore/dist/mcp/directory.js"]
    }
  }
}
```

The [server](../mcp/directory.ts) uses the official MCP TypeScript SDK. It reads `public/data/` at startup. Restart it after editing the data. `npm run mcp` starts the same server for local testing. The server does not fetch external links, write data or install packages.

| Tool                    | Example arguments                                                           |
| ----------------------- | --------------------------------------------------------------------------- |
| `list_categories`       | `{}`                                                                        |
| `search_resources`      | `{"query":"scroll","category":"animation","openSource":true}`               |
| `get_resource`          | `{"id":"gsap"}`                                                             |
| `get_related_resources` | `{"id":"three","limit":3}`                                                  |
| `recommend_resources`   | `{"query":"A cinematic website with scroll animations and interactive 3D"}` |

List tools accept `offset` from zero and `limit` from 1 to 25. Use `nextOffset` until it returns `null`. Search and recommendation support `category`, `subcategory`, `resourceType`, `framework`, `pricing` and `openSource`. Recommendations rank local matches for a required query. Search also supports `recommended`, `recent`, `alphabetical` and `relevance` sorting.
