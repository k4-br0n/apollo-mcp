# Apollo MCP Constitution

## Core Principles

### I. Documented Apollo API Only
All new tools must be grounded in Apollo's public REST API documentation or verified live behaviour. If an endpoint or field is undocumented, the tool description must say so and the implementation must fail safe rather than pretending support exists.

### II. Safe Revenue Operations
The MCP can read, search, enrich, and organise Apollo records, but outbound side effects are treated as high-risk. Sequence enrolment, sequence activation, destructive updates, and credit-consuming enrichment must remain explicit, narrow, and reviewable.

### III. Preserve Existing CRM State
Update helpers must avoid accidental overwrite semantics. Where Apollo replaces a full field set, such as contact label membership, append-style tools must read existing state, merge deterministically, and then write. Tools must document replacement behaviour when they expose it directly.

### IV. Secrets Never Leave the Environment
API keys, bearer tokens, cookies, and OAuth material must never be committed, logged, copied into docs, or displayed in tool responses. Configuration examples use placeholders only. Local testing uses environment variables.

### V. Build-Verified TypeScript
Every source change must pass `npm run build`. New Apollo tool surfaces should include lightweight smoke verification where practical: compiled tool-name presence, local stdio startup, or mocked client behaviour if tests are added.

## Project Constraints

- Runtime: Node.js 18+ with TypeScript ESM and the MCP SDK.
- Entry point: `src/index.ts`; tool groups live in `src/tools/` and expose `register*Tools(server, client)`.
- Apollo base API: `https://api.apollo.io/api/v1` via `x-api-key` header.
- Keep tool names stable and snake_case.
- Do not add broad raw HTTP passthrough tools; expose narrow, typed operations.
- Account/company labels have partial documented support: account label filtering and bulk-create label assignment are documented; adding labels to existing accounts is not documented and must not be promised without evidence.
- Contact labels are documented but update semantics replace labels; append helpers must preserve existing labels.

## Development Workflow

1. Confirm the Apollo API shape from docs/OpenAPI or live read-only inspection.
2. Add or update a narrow MCP tool schema with clear side-effect wording.
3. Implement via `ApolloClient` without logging secrets or payloads containing unnecessary PII.
4. Run `npm run build`.
5. Smoke-check compiled output for the new tool names and start the stdio server with a dummy key when no live API call is required.
6. Commit in small logical changes on `canonical`.

## Governance

This constitution governs development of this fork. Changes require an explicit rationale in the commit or spec artifact. Security and safe-side-effect rules override convenience. When Apollo API support is uncertain, prefer a documented workaround over undocumented mutation.

**Version**: 1.0.0 | **Ratified**: 2026-07-10 | **Last Amended**: 2026-07-10
