# AI Agent Instructions for Vellum

High-signal notes you are likely to miss. For routine facts (file lists, schema, API tables) read `STRUCTURE.md`, `TODO.md`, `DONE.md`, and `README.md` instead of asking.

## Quick Context

- Next.js 16 (App Router, React 19, Turbopack) + TypeScript 5.9 + Tailwind CSS 4.1
- PostgreSQL via the standard `pg` driver and Drizzle ORM 0.45.2 (Neon is a deployment option, not a code requirement)
- **Package manager: `bun`** (`bun.lock` is the primary lockfile)
- **Default/base branch in this checkout: `master`**
- **MCP tests only** — `bun run test:mcp` uses Node's built-in test runner; there is not yet an application-wide API/database/UI test suite
- **No checked-in CI or pre-commit workflow** — run `lint`, `typecheck`, `test:mcp`, and `build` locally

## Workflow

### Before Any Work

1. Read `TODO.md` for open work and `DONE.md` for shipped features.
2. **Check for overlaps** — scan the roadmap and relevant code before starting; work may already be partly or fully implemented.
3. Use the branch supplied by the coding environment. In managed sessions, do not switch, rename, or create branches. For ordinary local contributions, create a topic branch from the repository's current default branch (`master` in this checkout) and submit a pull request back to that branch unless maintainers specify otherwise.
4. Bump `package.json` and add a versioned `CHANGELOG.md` entry only for a release or when a maintainer requests a version bump. Ordinary feature and documentation changes do not require a version bump.

Follow the user's requested scope and project conventions. If a request appears to conflict with security, data safety, or the repository workflow, explain the concern and ask before taking a risky action.

### Before Committing

Run in this order (they catch different issues):

```bash
bun run lint       # flat ESLint config at eslint.config.mjs (no .eslintrc)
bun run typecheck  # tsc --noEmit, strict enabled
bun run test:mcp   # focused in-memory MCP server/client tests
bun run build      # production build / Turbopack smoke test
```

Commit with conventional commits: `type(scope): description`
Types: `feat`, `fix`, `docs`, `style`, `refactor`, `test`, `chore`, `perf`, `db`

## Database

### Environment

Copy `.env.example` to `.env` and set:

- `DATABASE_URL` — PostgreSQL connection used by the app runtime. A pooled URL is recommended when the provider offers one; Neon is supported but not required.
- `DIRECT_DATABASE_URL` — optional direct connection for Drizzle Kit migrations. `drizzle.config.ts` falls back to `DATABASE_URL` when it is absent.

### Commands

```bash
bun run db:generate   # Generate migration SQL/metadata from src/db/schema.ts
bun run db:migrate    # Apply committed migrations to the configured database
bun run db:push       # Push schema directly without migration files (local development only)
bun run db:studio     # Drizzle Studio
bun run db:seed       # Destructive full demo seed; disposable database only
```

`drizzle.config.ts` loads `.env` with `dotenv`; scripts run through Bun also use Bun's `.env` loading. These commands do not use a `dotenv-cli` wrapper.

### Changing Schema

1. Edit `src/db/schema.ts`.
2. Run `bun run db:generate`; review the generated SQL, snapshot, and journal updates under `drizzle/`.
3. Commit the schema and generated migration/metadata together.
4. Run `bun run db:migrate` only against a database you intend to update. Never point an experimental branch at a shared or production database without explicit approval. This repository currently has **no checked-in migration CI workflow**. For a local database, either test the generated migration with `db:migrate` configured to that database or use `db:push` for a schema-only test.

### Setup & Seeding

- The browser `/setup` flow creates the initial superadmin, first team, and “Getting Started” project. It only works while the `users` table is empty.
- `ensureDemoData()` is called by the login route in **development only**. It seeds default feature flags and a small demo dataset if the database has no users; it is not a production bootstrap and is not invoked on every API request.
- `src/db/seed.ts` contains the full demo dataset. `bun run db:seed` deletes all existing users, teams, projects, tasks, comments, team memberships, and activity logs before inserting data; use it only on a disposable database.

## Auth

Custom session auth in `src/lib/auth.ts`:

- Cookie name: `tf_session`, max-age 7 days
- Get current user: `await getSession()` (server components and API routes)
- Role gate: `requireRole(user, ['superadmin' | 'admin' | 'member'])`
- **Banned users are immediately evicted** by `getSession()` (session destroyed, treated as logged out)
- `inactive` users are blocked at login with a specific error
- Revoked sessions → `unauthorizedResponse()` clears both `tf_session` and `tf_impersonator` cookies immediately so the client can't replay them

### API Route Auth (HOF Wrappers)

Use the wrappers in `src/lib/hofs.ts` instead of manual `getSession()` + `if (!user) return 401` boilerplate.

**`withAuth(handler)`** — any authenticated user:
```ts
import { withAuth } from "@/lib/hofs";
import { NextResponse } from "next/server";

export const GET = withAuth(async (req, user) => {
  return NextResponse.json({ data: "Hello " + user.name });
});
```

**`withRole(roles)(handler)`** — role-restricted:
```ts
import { withRole } from "@/lib/hofs";

export const GET = withRole(["superadmin"])(async (req, user) => {
  return NextResponse.json({ secret: 42 });
});
```

**Bearer-token caveat:** these wrappers currently call `getSession()` without the request, so they authenticate browser cookies only. For an endpoint that should accept API tokens, use `getSession(req)` or `getSessionWithAuthMethod(req)` directly and verify the endpoint's documented behavior. Token support is endpoint-specific, not global.

**Future permission-manager migration** (TODO/role-permission-manager.md):  
When `requirePermission()` lands, add `withPermission(permission)` that composes on top of `withAuth`. Existing `withAuth`/`withRole` calls stay untouched — migrate gradually.

### Clearing Sessions

Use `clearSessionCookie(response)` from `@/lib/hofs` anywhere you need to destroy the browser's session (logout, stop-impersonation, etc.). It removes both `tf_session` and `tf_impersonator`.

### Bearer Token Auth

Users can create personal API tokens for external integrations (scripts, CI/CD, bots, agents). Tokens are managed from **Settings → API Tokens**.

- Token format: `vellum_<16-char-hex>`
- Auth header: `Authorization: Bearer vellum_...`
- Tokens are bcrypt-hashed in `api_tokens` table; only the prefix is stored for lookup
- `getSession(req?)` in `src/lib/auth.ts` tries cookie auth first, then falls back to Bearer token via `getTokenUser()` in `src/lib/api-auth.ts`
- `lastUsedAt` is throttled (updates only if >5min since last update)
- Expired tokens are rejected automatically

To use token auth in an API route, pass `req` to `getSession()`:
```ts
const user = await getSession(req); // tries cookie, then Bearer token
```

Token CRUD: `GET/POST /api/tokens`, `DELETE /api/tokens/[id]` (owner-only revoke).

## Architecture Quirks

- **Server Components are default.** Add `"use client"` only for interactivity.
- Path alias: `@/*` → `./src/*`
- **DB singleton uses `globalThis.__arenaNextJsPostgresqlPool`** in `src/db/index.ts` to avoid creating multiple pools in dev. Do not rename this global or switch to a plain `new Pool()` without preserving the pattern.
- **Next.js config is `next.config.ts`** and is intentionally empty/minimal.
- **Tailwind v4** uses `@tailwindcss/postcss` in `postcss.config.mjs`. Do not create a `tailwind.config.js`.
- Dark mode is class-based via `@custom-variant dark (&:where(.dark, .dark *))` in `globals.css`. The `.dark` class is toggled on `<html>` by `ThemeProvider`.
- **Use semantic tokens**, not raw `slate-*` or literal white/black. See [Theming](#theming) below.
- Real-time via **Pusher** (not raw WebSockets). Server code in `src/lib/pusher*.ts`, client singleton in `src/lib/pusher-client.ts`, hook in `src/hooks/useRealtime.ts`.
- Push notifications via Web Push (VAPID). Service worker at `public/sw.js`. Server utilities in `src/lib/push.ts`.

## Theming

All UI surfaces, text, borders, and overlays must use semantic tokens so they render correctly in both light and dark themes.

### Available Tokens (Tailwind v4 `@theme inline`)

| Token | Light | Dark | Use for |
|-------|-------|------|---------|
| `bg-surface-page` | `#ffffff` | `#020617` | Page / shell background |
| `bg-surface-card` | `#f8fafc` | `#0f172a` | Cards, panels, modals |
| `bg-surface-elevated` | `#ffffff` | `#1e293b` | Popovers and elevated surfaces |
| `bg-surface-base` | `#f1f5f9` | `#1e293b` | Inputs and inset surfaces |
| `bg-surface-strong` | `#e2e8f0` | `#334155` | Stronger surfaces and headers |
| `text-text-primary` | `#0f172a` | `#ffffff` | Headings, primary text |
| `text-text-secondary` | `#334155` | `#e2e8f0` | Body text |
| `text-text-muted` | `#64748b` | `#94a3b8` | Labels, descriptions |
| `text-text-dim` | `#94a3b8` | `#64748b` | Placeholders, disabled text |
| `text-text-inverse` | `#ffffff` | `#0f172a` | Text on brand/strong backgrounds |
| `border-border-subtle` | `#e2e8f0` | `rgba(255,255,255,0.05)` | Subtle dividers |
| `border-border-default` | `#cbd5e1` | `rgba(255,255,255,0.1)` | Card borders, inputs |
| `border-border-strong` | `#94a3b8` | `rgba(255,255,255,0.15)` | Focus rings, emphasis |
| `bg-overlay-hover` | `rgba(0,0,0,0.04)` | `rgba(255,255,255,0.05)` | Hover states |
| `bg-overlay-active` | `rgba(0,0,0,0.08)` | `rgba(255,255,255,0.1)` | Active/pressed states |
| `bg-overlay-5` / `bg-overlay-10` / `bg-overlay-15` | black-based | white-based | Custom opacity overlays |

### DOs and DON'Ts

**DO:**
```tsx
<div className="bg-surface-page text-text-primary border border-border-default">
  <p className="text-text-muted hover:bg-overlay-hover">Hover me</p>
</div>
```

**DON'T:**
```tsx
// Never hardcode literal dark-theme colors
<div className="bg-slate-950 text-white border border-white/10">
  <p className="text-slate-400 hover:bg-white/5">Hover me</p> {/* BAD */}
</div>
```

**Special cases:**
- **Modal backdrops** (`bg-black/50`, `bg-black/60`, `bg-black/70`) stay black in both themes for visual hierarchy.
- **Brand colors** (`brand-50` through `brand-900`) are static and don't change per theme.
- **`prose` content**: Use `prose dark:prose-invert` so markdown renders correctly in both themes.
- **Native controls** (`<select>`, scrollbars) auto-respect `color-scheme` set on `:root` and `.dark`.
- **Toaster** from Sonner follows `resolvedTheme` automatically via `ThemeAwareToaster`.

### Slate Colors

The custom `--slate-*` variables have the same values in light and dark mode; they do **not** invert. A class such as `bg-slate-950` therefore stays dark in both themes. For new theme-sensitive surfaces and text, prefer semantic tokens so the colors adapt to the selected theme.

## Required Conventions

### Activity Logging

New or modified API routes that change entities must write to `activity_logs` after the operation succeeds. Existing route coverage is not yet uniform; see the audit-coverage item in `TODO.md`.

```ts
import { getClientIP } from "@/lib/audit";

await db.insert(activityLogs).values({
  userId: user.id,
  action: "created_task" | "updated_task" | "deleted_task" | ...,  // prefix: created_, updated_, deleted_, changed_
  entityType: "task" | "comment" | "project" | "user",
  entityId: entity.id,
  details: `Created task: ${entity.title}`,
  ipAddress: getClientIP(req), // optional but preferred
});
```

### React Query Optimistic Updates

Every mutation must use the full optimistic-update pattern:

- `onMutate` — snapshot old data, apply optimistic change
- `onError` — rollback to snapshot, `toast.error("...")`
- `onSuccess` — replace temp IDs with real server data
- `onSettled` — invalidate queries to resync

Reference implementation: `src/hooks/useComments.ts`. Apply the same pattern to `useTasks.ts`, `useProjects.ts`, `useTeams.ts`, `useUsers.ts`, `useMilestones.ts`, etc.

### In-App Notifications

After mutating an entity (task assignment, status change, comment), also send an in-app notification if there is a relevant recipient:

```ts
import { sendInAppNotification } from "@/lib/notifications";

await sendInAppNotification({
  userId: assigneeId,
  type: "task_assigned", // or "status_changed", "new_comment", etc.
  title: "New Task Assigned",
  content: `${actorName} assigned you "${taskTitle}"`,
  entityType: "task",
  entityId: taskId,
  actorUserId: actorId,
});
```

- `sendInAppNotification()` checks `inAppEnabled` preferences automatically
- Broadcasts to Pusher channel `user-${userId}` for real-time badge updates
- Always place after the DB mutation succeeds and after the `activityLogs` insert

### User Impersonation

Superadmin can impersonate any non-superadmin user via the Impersonation feature:

- **API**: `POST /api/super-admin/impersonate` — creates a session as target user, stores superadmin session in `tf_impersonator` cookie
- **API**: `POST /api/super-admin/impersonate/stop` — reverts to superadmin session
- **Banner**: Amber banner at top of dashboard when impersonating, with "Stop Impersonating" button
- **Audit**: Impersonation logged with `action: "impersonated_user"`, `tag: "impersonation"`, superadmin details in `details` field
- **Auth**: Cookie `tf_impersonator` stores superadmin's original session ID; main `tf_session` cookie is set to impersonation session
- **No lastLoginAt / lastSeenAt update**: Impersonation skips `userSessions` insert **and** last-seen tracking to avoid polluting the target user's activity history

### Feature Flags

The database-backed feature-flag system is implemented. Every new **optional** feature must declare and check a flag; core features (auth, sessions, and basic CRUD) are never toggleable.

- Add new defaults through the feature-flag seed data in `src/db/bootstrap.ts` and document the key in the relevant task plan.
- Check the flag with `isFeatureEnabled("category.featureName")` before executing optional logic.
- When disabled, skip the feature's optional side effects and UI; do not partially write feature-specific data.
- Verify behavior when a flag is disabled and when it is re-enabled. The in-memory flag cache is refreshed by the superadmin update endpoint.
- See `TODO/feature-flags.md` for the archived implementation plan and `DONE.md` for shipped phases.

Example:
```ts
import { isFeatureEnabled } from "@/lib/feature-flags";

if (await isFeatureEnabled("tracking.lastSeen")) {
  await updateLastSeen(userId, ip);
}
```

### Caching

There is no shared cache layer yet. Caching is tracked in [TODO/caching.md](TODO/caching.md); do not import the proposed `src/lib/cache.ts` API until it is implemented. The feature-flag lookup has its own 60-second in-memory cache in `src/lib/feature-flags.ts`.

## Documentation Update Rule

**Any file add / remove / rename must update:**

- `TODO.md` — mark tasks done, add new ones if discovered
- `DONE.md` — move completed tasks from `TODO.md` here
- `STRUCTURE.md` — update file tree, exports, API route tables, data flow
- `AGENTS.md` — update conventions or workflow if behavior changes

**When marking a task as done, re-run the overlap check:** review its scope against remaining `TODO.md` items, and if it fixes or fully covers another task, mark that one done too. Note the dependency in the commit message or a brief comment — this prevents future agents from redoing work that's already handled.

## Deploy (Vercel)

```bash
bun run vercel:build    # Generate migration files, then next build; does not apply migrations
bun run vercel:deploy   # Apply migrations, then run `vercel --prod`
```

`vercel:deploy` uses `DIRECT_DATABASE_URL` when available and otherwise falls back to `DATABASE_URL`. Review the target database before running it. This repository does not contain a GitHub Actions migration workflow or any checked-in CI workflow; configure production migration application explicitly as part of the deployment process. Do **not** commit `.env` files.

## Changelog

Update `CHANGELOG.md` for release work and notable user-facing changes. The project follows [Keep a Changelog](https://keepachangelog.com/):

```markdown
## [Unreleased]

### Changed
- Concise user-visible change

## [1.12.0] - 2026-09-08

### Added
- Concise user-visible change
```

- Keep the versioned release number aligned with `package.json` when publishing a release.
- Use the actual release date for a versioned section; use `[Unreleased]` for work not yet released.
- Categories: `Added`, `Changed`, `Fixed`, `Deprecated`, `Removed`, `Security`.
- Keep entries concise; reference issue/PR numbers when available.
- A documentation-only change does not require a version bump.
