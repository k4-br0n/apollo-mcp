# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run build   # compile TypeScript to dist/ (runs automatically on npm install via prepare)
npm run dev     # TypeScript watch mode
```

The build runs `tsc && shx chmod +x dist/index.js`. There are no tests yet.

To run the server locally for manual testing:
```bash
APOLLO_API_KEY=your-key node dist/index.js
```

## Architecture

This is a TypeScript MCP (Model Context Protocol) server published as an npm package. Users run it via `npx apollo-mcp` with `APOLLO_API_KEY` set in their environment.

**Entry point:** `src/index.ts` — reads `APOLLO_API_KEY`, constructs the `ApolloClient`, creates the `McpServer`, registers all tool groups, then connects a `StdioServerTransport`.

**HTTP client:** `src/client.ts` — thin wrapper around `fetch` (Node 18+). Sends `x-api-key` header on every request. Base URL is `https://api.apollo.io/api/v1`. GET requests serialize params to query string (arrays become `key[]` params); POST/PATCH send JSON bodies.

**Tools:** Each file in `src/tools/` registers a group of related MCP tools:

| File | Tools | Apollo endpoints |
|---|---|---|
| `people.ts` | search_people, enrich_person, bulk_enrich_people | `/mixed_people/api_search`, `/people/match`, `/people/bulk_match` |
| `organizations.ts` | search_organizations, enrich_organization, get_organization, get_organization_job_postings | `/mixed_companies/search`, `/organizations/enrich`, `/organizations/:id` |
| `contacts.ts` | search_contacts, get_contact, create_contact, update_contact, bulk_create_contacts, append_contact_labels, list_contact_stages | `/contacts/*`, `/contact_stages` |
| `accounts.ts` | search_accounts, get_account, create_account, update_account, bulk_create_accounts, list_account_stages | `/accounts/*`, `/account_stages` |
| `sequences.ts` | search_sequences, add_contacts_to_sequence, update_contact_sequence_status, get_sequence_email_stats, activate_sequence, deactivate_sequence | `/emailer_campaigns/*` |
| `deals.ts` | list_deals, get_deal, create_deal, update_deal, list_deal_stages | `/opportunities/*`, `/deal_stages` |
| `tasks.ts` | search_tasks, create_tasks | `/tasks/*` |
| `admin.ts` | get_users, get_email_accounts, get_api_usage, get_custom_fields | `/users`, `/email_accounts`, `/usage_stats/*`, `/fields` |
| `labels.ts` | list_labels | `/labels` |

Each tool file exports a single `register*Tools(server, client)` function. All tool handlers follow the same pattern: call the API, return `ok(result)` on success or `err(e)` on failure. The `ok`/`err` helpers are defined locally in each file.

## MCP SDK conventions

- Uses `@modelcontextprotocol/sdk` with `McpServer` (high-level API) and `StdioServerTransport`
- `server.registerTool(name, config, handler)` — `inputSchema` is a **Zod raw shape** (plain object of Zod types, NOT `z.object({...})`)
- All logging goes to `stderr` (never `stdout` — that's reserved for MCP protocol messages)
- Import paths use `.js` extension (required for ESM with `"module": "NodeNext"`)

## Git commits

- Commit in small, logical portions (one concern per commit)
- Write concise commit messages — no attribution, no `Co-Authored-By` lines

## Apollo API notes

- Base URL: `https://api.apollo.io/api/v1`
- Auth: `x-api-key` header
- Several endpoints (sequences, deals, tasks, API usage stats) require a **Master API Key** — standard keys return `403`
- Enrichment endpoints consume credits per match
- Search endpoints paginate via `page` / `per_page` (max 100/page, 50,000 total records)
- Rate limit exceeded returns HTTP `429`
- Apollo UI lists are API `labels`. `GET /labels` lists them. Contact create/update accepts `label_names`, but contact update replaces existing labels; use read-merge-write for append semantics. Account search accepts `account_label_ids`, and account bulk create accepts `append_label_names`; the public OpenAPI does not document adding labels to existing accounts.
