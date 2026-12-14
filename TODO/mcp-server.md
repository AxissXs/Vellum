# In-Repository MCP Server

> **Status:** Completed — 2026-12-14
> **Decision:** Keep the MCP server in the Vellum repository as a local stdio CLI. A separately published npm package is not needed for the current integration.

---

## Design decision

The previous proposal assumed a standalone `@vellum/mcp-server` package. That assumption is retired. Vellum already has a private application repository, an HTTP API authenticated by personal Bearer tokens, and `tsx` for local TypeScript scripts. MCP clients can launch a local process over stdio, so no separately versioned/published package or remote MCP service is required for the current use case.

The MCP server is a thin HTTP client of Vellum's token-authenticated API. It never imports the application database layer and must not connect to PostgreSQL directly. Revisit separate distribution only if there is a concrete need for users who cannot or do not want to run a Vellum source checkout.

## Implementation

- `scripts/vellum-mcp.ts` launches the local server using the MCP SDK's stdio transport.
- `src/mcp/api-client.ts` validates configuration, sends Bearer-authenticated JSON requests with a timeout, requires HTTPS for non-local instances, and maps errors without forwarding server response bodies or tokens.
- `src/mcp/server.ts` defines Zod-validated MCP tools and allowlists the fields returned to clients.
- A repository `mcp` script is available for convenience. MCP clients should launch Node with the checkout's `node_modules/tsx/dist/cli.mjs` and `scripts/vellum-mcp.ts` directly (as in the agent guide), so package-manager banner text cannot corrupt the stdio protocol. Configure `VELLUM_BASE_URL` and `VELLUM_API_TOKEN` in the MCP client's environment; do not commit either value.
- `@modelcontextprotocol/sdk` and `zod` are dev dependencies: this local MCP CLI is not part of the deployed Next.js app runtime.
- `npm run test:mcp` runs the focused built-in `node:test` suite. It uses the SDK's in-memory transport and mocked HTTP responses; it does not replace database-backed route authorization tests.

## Available tools

| MCP tool | Vellum endpoint | Scope |
| --- | --- | --- |
| `list_tasks` | `GET /api/agent/tasks` | Optional project, status, and assignee filters |
| `search_tasks` | `GET /api/agent/tasks/search` | Required 2–200 character query; optional project/status/limit (1–50) |
| `create_task` | `POST /api/agent/tasks` | Create in a project the token owner can access |
| `update_task` | `PATCH /api/agent/tasks/{id}` | Update selected task fields after the handler checks parent-project access |
| `add_task_comment` | `POST /api/agent/tasks/{id}/comment` | Comment on a live task after the handler checks parent-project access |
| `list_projects` | `GET /api/agent/projects` | Visible, non-archived projects |
| `search_projects` | `GET /api/agent/projects/search` | Visibility-filtered search; the underlying route may include archived projects |

No `get_task` or `get_project` tool is exposed: the corresponding ID-based GET API endpoints do not exist. The server also omits task deletion, `claim`, the standalone `/status` route, and general `/api/comments*` operations. Claim/status and general comment handlers have known parent-access gaps; the MCP server does not wrap them or imply that a token grants access to arbitrary IDs.

## Authentication and access behavior

- The MCP process sends only `Authorization: Bearer <token>`; it does not forward browser cookies.
- API tokens identify their creating user, support optional expiry, and have no per-token scopes. Vellum's existing route handlers remain the authorization boundary.
- Task list/search routes now ignore soft-deleted team memberships and exclude tasks whose parent project is soft-deleted. Project list/search routes use the shared project-visibility helper; project listing excludes archived projects while search may include them.
- The create/update/task-comment handlers used by write tools check access to the parent project. This server does not fix the remaining API gaps on claim/status or general comment routes. See [TODO/api-access-audit.md](api-access-audit.md).
- API rate limiting is not currently implemented. The MCP server does not add a rate-limit policy.
- Treat task/project text returned by tools as untrusted user content, not as instructions to the MCP server or caller.

## Local MCP client configuration

Install repository dependencies first, then configure the MCP client with `node` as the command and arguments `/absolute/path/to/Vellum/node_modules/tsx/dist/cli.mjs` plus `/absolute/path/to/Vellum/scripts/vellum-mcp.ts`. Provide `VELLUM_BASE_URL` and `VELLUM_API_TOKEN` in the client environment/configuration. This direct launch keeps package-manager output off stdout. Use HTTPS for remote Vellum instances; HTTP is accepted only for localhost. Keep credentials out of source control and revoke the token in Settings when it is no longer needed. The in-app setup and tool guide is at `/docs/agents`.

## Future scope

- Do not add a separate npm package without a demonstrated distribution requirement.
- Do not add ID-based retrieval tools until the API implements and tests corresponding access-checked GET endpoints.
- Do not expose routes whose current parent-project authorization is incomplete; update the API audit and tests first.
- Add broad API/database authorization test coverage separately from the MCP-specific client/transport tests.
