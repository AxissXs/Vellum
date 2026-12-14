# Project Structure — Vellum

_Last reviewed: 2026-12-14 against the checked-in source. Route methods and authentication notes below are based on the current route handlers; the source remains authoritative._

## Repository root

| Path | Purpose |
| --- | --- |
| `README.md` | Product overview, setup, scripts, deployment, and API links |
| `AGENTS.md` | High-signal repository conventions for coding agents |
| `CONTRIBUTIONS.md` | Contributor setup, workflow, checks, and pull-request guidance |
| `TODO.md`, `TODO/` | Open roadmap and detailed plans (some plans are marked historical) |
| `DONE.md` | Shipped feature history; not a claim that every feature has an automated test |
| `CHANGELOG.md` | Keep a Changelog-style release history and unreleased changes |
| `.env.example` | Example runtime and integration configuration; do not commit `.env` |
| `package.json` | Package metadata and Bun/npm scripts |
| `bun.lock`, `package-lock.json` | Bun is the documented package manager; both lockfiles are present |
| `drizzle.config.ts` | Drizzle Kit PostgreSQL migration configuration |
| `drizzle/` | Committed migration SQL and Drizzle metadata |
| `public/sw.js` | Web Push service worker |
| `scripts/apply-theme-tokens.ts`, `scripts/vellum-mcp.ts` | Theme-token maintenance and local MCP stdio server entry points |
| `next.config.ts`, `tsconfig.json`, `eslint.config.mjs`, `postcss.config.mjs` | Next.js, TypeScript, ESLint, and Tailwind/PostCSS configuration |
| `LICENSE` | MIT license |

## Source layout

```text
src/
├── app/          # Next.js App Router pages, layouts, API routes, and in-app docs
├── components/   # Shared UI and dashboard components
├── db/           # Drizzle schema/client, development bootstrap, and full demo seed
├── hooks/        # React Query data, mutation, session, realtime, and notification hooks
├── lib/          # Authentication, access checks, audit, APIs, notifications, and integrations
├── mcp/          # MCP tool server and token-authenticated Vellum HTTP client
└── providers/    # React Query and theme providers
```

### Important modules

- `src/app/globals.css` defines semantic surface, text, border, overlay, and status tokens. Semantic tokens change with the light/dark theme; the custom `--slate-*` scale does **not** invert between themes.
- `src/app/layout.tsx` is the root layout; `src/app/dashboard/layout.tsx` protects dashboard pages and provides the dashboard shell.
- `src/app/dashboard/super-admin/` contains the superadmin panels for users, activity, sessions, audit, trash, health, roles/permissions, feature flags, and Telegram configuration.
- `src/app/dashboard/projects/[id]/` contains the project detail page, project Kanban, task detail modal, and project management panel.
- `src/components/` includes `Sidebar`, `LoginForm`, `ThemeToggle`, `ImpersonationBanner`, notification and push controls, rich-text UI, team/task pickers, and `ui/Switch`.
- `src/hooks/` includes task, project, team, user, comment, milestone, session, notification, Telegram, push, keyboard-shortcut, and realtime hooks.
- `src/providers/ThemeProvider.tsx` supports `light`, `dark`, and `system` modes; `src/providers/QueryProvider.tsx` provides React Query and toast UI.

## Browser pages

| URL | Entry point | Purpose |
| --- | --- | --- |
| `/` | `src/app/page.tsx` | Redirects to the appropriate login/dashboard destination |
| `/login` | `src/app/login/page.tsx` | Sign-in page |
| `/setup` | `src/app/setup/page.tsx` | First-user setup; creates a superadmin, team, and “Getting Started” project |
| `/dashboard` | `src/app/dashboard/page.tsx` | Dashboard home |
| `/dashboard/activity` | `src/app/dashboard/activity/page.tsx` | Activity feed |
| `/dashboard/admin` | `src/app/dashboard/admin/page.tsx` | Admin UI |
| `/dashboard/kanban` | `src/app/dashboard/kanban/page.tsx` | Cross-project Kanban board |
| `/dashboard/projects` | `src/app/dashboard/projects/page.tsx` | Project directory |
| `/dashboard/projects/[id]` | `src/app/dashboard/projects/[id]/page.tsx` | Project detail and task board |
| `/dashboard/tasks` | `src/app/dashboard/tasks/page.tsx` | Cross-project task view |
| `/dashboard/teams` | `src/app/dashboard/teams/page.tsx` | Team management |
| `/dashboard/settings` | `src/app/dashboard/settings/page.tsx` | User settings, notification preferences, sessions, and API tokens |
| `/dashboard/super-admin` | `src/app/dashboard/super-admin/page.tsx` | Superadmin console |
| `/docs/api` | `src/app/docs/api/page.tsx` | Selected HTTP API reference and machine-readable spec links |
| `/docs/agents` | `src/app/docs/agents/page.tsx` | REST API and in-repository MCP integration guide for agents |

## API route inventory

Methods below are exported by each `route.ts`. Dynamic segments use Next.js `[id]` syntax.

### Authentication, sessions, users, and teams

| Route | Methods |
| --- | --- |
| `/api/auth/change-password` | `POST` |
| `/api/auth/login` | `POST` |
| `/api/auth/logout` | `POST` |
| `/api/auth/me` | `GET` |
| `/api/setup` | `GET`, `POST` |
| `/api/sessions/me` | `GET`, `DELETE` |
| `/api/sessions/me/[id]` | `DELETE` |
| `/api/users` | `GET`, `POST` |
| `/api/users/[id]` | `PATCH`, `DELETE` |
| `/api/teams` | `GET`, `POST` |
| `/api/teams/[id]` | `PATCH`, `DELETE` |
| `/api/teams/[id]/members` | `POST`, `DELETE` |
| `/api/tokens` | `GET`, `POST` |
| `/api/tokens/[id]` | `DELETE` |

### Projects, tasks, comments, and agent APIs

| Route | Methods |
| --- | --- |
| `/api/projects` | `GET`, `POST` |
| `/api/projects/search` | `GET` |
| `/api/projects/[id]` | `GET`, `PATCH`, `DELETE` |
| `/api/projects/[id]/milestones` | `GET`, `POST` |
| `/api/milestones/[id]` | `PATCH`, `DELETE` |
| `/api/tasks` | `GET`, `POST` |
| `/api/tasks/search` | `GET` |
| `/api/tasks/[id]` | `PATCH`, `DELETE` |
| `/api/comments` | `GET`, `POST` |
| `/api/comments/[id]` | `PATCH`, `DELETE` |
| `/api/agent/tasks` | `GET`, `POST` |
| `/api/agent/tasks/search` | `GET` |
| `/api/agent/tasks/[id]` | `PATCH`, `DELETE` |
| `/api/agent/tasks/[id]/claim` | `POST` |
| `/api/agent/tasks/[id]/status` | `POST` |
| `/api/agent/tasks/[id]/comment` | `POST` |
| `/api/agent/projects` | `GET` |
| `/api/agent/projects/search` | `GET` |

### Notifications and integrations

| Route | Methods |
| --- | --- |
| `/api/activity` | `GET` |
| `/api/notifications` | `GET` |
| `/api/notifications/[id]` | `PATCH` |
| `/api/notifications/mark-all-read` | `POST` |
| `/api/push/subscribe` | `POST`, `DELETE` |
| `/api/push/preferences` | `GET`, `PATCH` |
| `/api/telegram/config` | `GET` |
| `/api/telegram/pairing-code` | `GET` |
| `/api/telegram/status` | `GET` |
| `/api/telegram/supergroup-code` | `POST` |
| `/api/telegram/topic-code` | `POST` |
| `/api/telegram/unlink` | `DELETE` |
| `/api/telegram/webhook` | `POST` |

### Superadmin and system APIs

| Route | Methods |
| --- | --- |
| `/api/super-admin/activity` | `GET` |
| `/api/super-admin/audit` | `GET` |
| `/api/super-admin/audit/[id]` | `GET` |
| `/api/super-admin/audit/export` | `GET` |
| `/api/super-admin/feature-flags` | `GET`, `PUT` |
| `/api/super-admin/health` | `GET` |
| `/api/super-admin/impersonate` | `POST` |
| `/api/super-admin/impersonate/stop` | `POST` |
| `/api/super-admin/permissions` | `GET` |
| `/api/super-admin/restore` | `PATCH` |
| `/api/super-admin/sessions` | `GET` |
| `/api/super-admin/sessions/[id]` | `DELETE` |
| `/api/super-admin/telegram/settings` | `GET`, `PATCH` |
| `/api/super-admin/telegram/stats` | `GET` |
| `/api/super-admin/telegram/test` | `POST` |
| `/api/super-admin/telegram/topics` | `POST` |
| `/api/super-admin/trash` | `GET` |
| `/api/super-admin/users` | `GET` |
| `/api/super-admin/users/[id]` | `GET`, `PATCH` |
| `/api/docs` | `GET` |
| `/api/docs/postman` | `GET` |
| `/api/feature-flags` | `GET` |
| `/api/health` | `GET` |
| `/api/stats` | `GET` |

## Authentication and API documentation scope

- `src/lib/auth.ts` owns the `tf_session` cookie (seven-day session), session lookup, login checks, and optional Bearer-token fallback.
- `src/lib/hofs.ts` provides `withAuth` and `withRole`. Those wrappers call `getSession()` without a request, so they currently accept session cookies only.
- A route accepts Bearer tokens only if it passes its `NextRequest` to `getSession(req)` or `getSessionWithAuthMethod(req)`. Token support is endpoint-specific.
- **Cookie or Bearer:** `/api/tasks` (`GET`, `POST`), `/api/tasks/[id]` (`PATCH`, `DELETE`), `/api/comments` (`GET`, `POST`), and all current `/api/agent/*` handlers.
- **Cookie only:** `/api/tasks/search`, `/api/projects/*`, `/api/milestones/[id]`, `/api/comments/[id]`, and token-management routes (`/api/tokens*`). Other routes must be checked individually; token support is not global.
- `src/lib/api-auth.ts` validates personal `vellum_<16-hex-character>` API tokens. Tokens are user-bound, have optional expiry, and do not have per-token scopes.
- Visibility helpers live in `src/lib/project-visibility.ts` (list filtering) and `src/lib/project-access.ts` (single-project access). List filters now ignore soft-deleted team memberships, and task list/search excludes tasks in soft-deleted projects. ID-based claim/status and general comment checks remain inconsistent; see `TODO/api-access-audit.md`.
- `GET /api/docs` returns the OpenAPI 3.0.3 subset in `src/lib/openapi.ts`; it covers selected task, project, agent, and token operations, not every route.
- `GET /api/docs/postman` returns the Postman v2.1.0 sample collection in `src/lib/postman.ts`; it includes task/agent examples and a cookie-login flow for session-only token management.
- `/docs/api` documents selected HTTP endpoints; `/docs/agents` documents HTTP usage and the in-repository stdio MCP server. MCP tools call the token-authenticated `/api/agent/*` API; there is no separate package. See the completed decision/implementation note in `TODO/mcp-server.md`.

## Database and runtime configuration

- `src/db/schema.ts` defines PostgreSQL tables, enums, relations, and indexes. Major tables include `users`, `teams`, `teamMembers`, `projectTeams`, `projects`, `projectMilestones`, `projectNotes`, `tasks`, `comments`, `sessions`, `userSessions`, `activityLogs`, `activityLogSnapshots`, `apiTokens`, `featureFlags`, `notifications`, `notificationPreferences`, `pushSubscriptions`, `platformSettings`, `telegramPairingCodes`, and `telegramTopicCodes`.
- Enums include user role/status, task status/priority, and notification event type.
- `src/db/index.ts` creates the Drizzle client with `pg.Pool` using `DATABASE_URL`; it reuses a `globalThis` pool in development.
- `drizzle.config.ts` loads `.env` with `dotenv` and uses `DIRECT_DATABASE_URL`, falling back to `DATABASE_URL`, for Drizzle Kit.
- `src/db/bootstrap.ts` is invoked by the login route only in development. It seeds default feature flags and a small demo dataset when the users table is empty; it is not an every-request or production seed.
- `src/db/seed.ts` is the manual full demo seed. It deletes existing users, teams, projects, tasks, comments, memberships, and activity logs before inserting demo data (8 users, 4 teams, 5 projects, 18 tasks); use only on a disposable database.
- Migration SQL and snapshots are under `drizzle/`; the journal is `drizzle/meta/_journal.json`. This repository currently has no checked-in migration CI workflow.

## Core libraries and integrations

| Module | Responsibility |
| --- | --- |
| `src/lib/auth.ts`, `api-auth.ts`, `hofs.ts` | Session, token, and role-based route authentication |
| `src/lib/project-access.ts`, `project-visibility.ts` | Project access and list visibility helpers |
| `src/lib/audit.ts` | Request IP extraction and structured activity/snapshot logging |
| `src/lib/feature-flags.ts` | Database-backed flag lookup with a 60-second in-memory cache |
| `src/lib/last-seen.ts` | Per-process 60-second last-seen throttle; updates are gated by `tracking.lastSeen` |
| `src/lib/notifications.ts` | In-app, push, and Telegram dispatch helpers |
| `src/lib/push.ts`, `public/sw.js` | Web Push / VAPID server and browser support |
| `src/lib/telegram.ts` | Telegram Bot API helpers; bot configuration is stored in platform settings |
| `src/lib/pusher.ts`, `pusher-broadcast.ts`, `pusher-client.ts`, `pusher-channels.ts` | Server broadcasts and browser Pusher subscriptions |
| `src/lib/openapi.ts`, `postman.ts` | Selected OpenAPI and Postman document generators |
| `src/lib/api.ts` | Browser-side JSON API helpers |
| `src/mcp/api-client.ts`, `src/mcp/server.ts` | MCP schemas/tools and safe Bearer-authenticated HTTP client; no direct DB access |

Optional feature behavior is checked through feature flags in the relevant libraries. Defaults are inserted by the development bootstrap; superadmins manage flags through `/api/super-admin/feature-flags`.

## Scripts and checks

Scripts currently declared in `package.json`:

| Script | Command / effect |
| --- | --- |
| `dev` | `next dev` |
| `build` | `next build` |
| `start` | `next start` |
| `lint` | `eslint .` |
| `typecheck` | `tsc --noEmit` |
| `db:generate` | `drizzle-kit generate` |
| `db:migrate` | `drizzle-kit migrate` |
| `db:push` | `drizzle-kit push` (schema push without migration files; local development only) |
| `db:studio` | `drizzle-kit studio` |
| `db:seed` | `tsx src/db/seed.ts` (destructive full demo seed) |
| `mcp` | `tsx scripts/vellum-mcp.ts` (local stdio MCP server; requires `VELLUM_BASE_URL` and `VELLUM_API_TOKEN`) |
| `test:mcp` | `tsx --test src/mcp/server.test.ts` (focused MCP tests using mocked HTTP and in-memory transport) |
| `vercel:build` | Generate migration files, then run `next build`; does not apply migrations |
| `vercel:deploy` | Apply migrations, then run `vercel --prod` |

`test:mcp` is the only automated test suite in this checkout; broad API/database/UI coverage and checked-in CI are still absent. Apply migrations only to a database you intend to update; never point experimental work at a shared database without approval.

## Data flow at a glance

```text
Browser
  ├─ App Router pages and client components
  └─ /api/* route handlers
       ├─ session cookie, or Bearer token on explicitly enabled endpoints
       ├─ Drizzle ORM → pg.Pool → PostgreSQL
       └─ optional side effects: Pusher, Web Push, Telegram

MCP client
  └─ local stdio process (scripts/vellum-mcp.ts)
       └─ Bearer-authenticated HTTP → selected /api/agent/* routes → same Vellum API
```
