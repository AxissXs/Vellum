# Vellum

A modern team management platform with Kanban boards, task tracking, project visibility controls, and real-time collaboration. Built with Next.js 16, React 19, PostgreSQL, and Drizzle ORM.

## Why Vellum?

Most team management tools are expensive, bloated, or difficult to self-host and extend. Vellum aims to be simple by default, powerful when needed, and straightforward to adapt to a team's workflow.

## Our Story

Like many teams, we tried Jira, Trello, and a long list of alternatives. We eventually started Vellum to have a tool that was simple to run, customize, and extend. We open-sourced it so other teams can build on the same foundation.

## Name & Meaning

Vellum is prepared animal skin or membrane historically used as a durable writing material. The name reflects the project's goal: provide a clear, reliable foundation for organizing and shipping work.

## Roadmap

See [TODO.md](TODO.md) for open work and [DONE.md](DONE.md) for shipped features. Detailed plans for active work live in `TODO/`; completed plans are marked as historical.

## Features

- **Kanban boards** — Drag-and-drop task management across projects
- **Projects and teams** — Company-, team-, and private-visibility projects
- **Task management** — Status, priority, assignee, due date, comments, and soft delete
- **Roles** — Superadmin, admin, and member (dynamic roles and granular permissions are planned)
- **Audit and recovery** — Activity history, audit snapshots, CSV export, and a superadmin trash/restore view
- **Dashboard** — Project and task counts plus completion metrics
- **Notifications** — In-app, browser push, and optional Telegram notifications
- **Realtime updates** — Pusher-based task and comment updates
- **Agent integration** — Personal API tokens, task/project endpoints, and an in-repository stdio MCP server (not separately published)

## Tech Stack

| Category | Technology |
| --- | --- |
| Framework | Next.js 16 App Router, React 19 |
| Database | PostgreSQL with Drizzle ORM 0.45 |
| Authentication | Custom session cookies with bcryptjs; optional Bearer API tokens on selected endpoints |
| Realtime | Pusher Channels |
| Styling | Tailwind CSS 4 |
| Language | TypeScript 5.9 (strict mode) |
| Package manager | Bun (`bun.lock` is the primary lockfile) |

The database layer uses the standard PostgreSQL `pg` driver. Neon is one supported deployment option; the code does not use a Neon-only database client.

## Quick Start

### Prerequisites

- Node.js 20.9 or newer, plus Bun for the documented scripts
- A PostgreSQL database

### Install and configure

```bash
git clone <repo-url>
cd Vellum
bun install
cp .env.example .env
# Set DATABASE_URL. Set DIRECT_DATABASE_URL for migrations if you use a
# separate direct connection; otherwise it falls back to DATABASE_URL.
```

Apply the committed migrations, then start the development server:

```bash
bun run db:migrate
bun run dev
```

On a fresh development database, the development login route bootstraps a small demo dataset. Alternatively, use the `/setup` page to create the initial superadmin and team.

### Optional full demo seed

`bun run db:seed` creates the full demo dataset, including the accounts below. **It deletes all existing users, teams, projects, tasks, comments, team memberships, and activity logs before inserting demo data. Use it only on a disposable database; never run it where you need to preserve data.**

| Role | Email | Password |
| --- | --- | --- |
| Superadmin | `alex@vellum.app` | `password123` |
| Admin | `sarah@vellum.app`, `lisa@vellum.app` | `password123` |
| Member | `marcus@vellum.app`, `emily@vellum.app`, `david@vellum.app`, `james@vellum.app`, `anna@vellum.app` | `password123` |

## Project Structure

```text
src/
├── app/              # App Router pages, layouts, API routes, and in-app API guides
├── components/       # Shared UI components
├── db/               # Drizzle client, schema, demo seed, development bootstrap
├── hooks/             # React Query mutations and realtime/notification hooks
├── lib/               # Auth, visibility, audit, API, Pusher, push, Telegram utilities
├── mcp/               # In-repository MCP tools and token-authenticated HTTP client
└── providers/         # React Query and theme providers

drizzle/               # Committed PostgreSQL migrations and Drizzle metadata
public/sw.js            # Web Push service worker
scripts/                # Repository scripts
```

See [STRUCTURE.md](STRUCTURE.md) for the current route inventory, schema overview, and data flow.

## API and Agent Guides

- In-app API overview: `/docs/api`
- In-app agent integration guide: `/docs/agents`
- OpenAPI 3.0.3 subset: `GET /api/docs`
- Postman collection subset: `GET /api/docs/postman`

The OpenAPI spec documents selected task, project, agent, and token operations. The Postman collection includes selected task and agent requests plus session-cookie token-management examples; neither artifact is a complete description of every application route. Bearer tokens are accepted only by endpoints that explicitly support them. A local stdio MCP server is included in this repository; it is not a separately published npm package. See `/docs/agents` for a client launch configuration that keeps package-manager output off the stdio protocol, plus its tool scope and access caveats.

## Development

Read [AGENTS.md](AGENTS.md) for project conventions and [CONTRIBUTIONS.md](CONTRIBUTIONS.md) for the contribution workflow. A focused MCP test command is available; broader application test coverage and a checked-in CI workflow are not yet configured.

### Available scripts

```bash
# Development
bun run dev

# Database
bun run db:generate      # Generate a migration from schema changes
bun run db:migrate       # Apply committed migrations to the configured database
bun run db:push          # Push schema directly (no migration files; local use)
bun run db:studio        # Open Drizzle Studio
bun run db:seed          # Destructive full demo seed; disposable DB only

# Quality
bun run lint
bun run typecheck
bun run test:mcp       # MCP tools/client tests; not a full API/UI test suite
bun run build

# Local MCP server script (MCP client config should launch Node + the local tsx CLI directly)
bun run mcp

# Vercel helpers
bun run vercel:build     # Generate migrations, then run next build; does not apply migrations
bun run vercel:deploy    # Run db:migrate, then `vercel --prod`
```

Use `db:migrate` only against a database you intend to update. There is no migration GitHub Actions workflow in this repository; production migration application must be part of the deployment process configured by the operator.

## Deployment (Vercel)

1. Import the repository in Vercel and configure the environment variables required by the features you enable.
2. Set `DATABASE_URL` for runtime access. Set `DIRECT_DATABASE_URL` for migrations when the runtime URL is pooled; Drizzle falls back to `DATABASE_URL` if it is omitted.
3. Apply migrations to the production database before deploying, using an approved release step (or `bun run vercel:deploy` from an environment with the Vercel CLI and correct database credentials).
4. If you configure Vercel to use `bun run vercel:build`, note that it generates migration files and builds the app; it does **not** apply migrations.

### Environment variables

| Variable(s) | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection used by the app |
| `DIRECT_DATABASE_URL` | Optional direct connection used by Drizzle migrations; falls back to `DATABASE_URL` |
| `PUSHER_APP_ID`, `PUSHER_KEY`, `PUSHER_SECRET`, `PUSHER_CLUSTER`, `NEXT_PUBLIC_PUSHER_KEY`, `NEXT_PUBLIC_PUSHER_CLUSTER` | Pusher server/client configuration for realtime updates |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` | Web Push configuration |
| `NEXT_PUBLIC_APP_URL` | Public app URL used when configuring Telegram webhooks (Vercel can also provide `VERCEL_URL`) |
| `NEXT_PUBLIC_APP_VERSION` | Optional client-displayed version; keep it aligned with `package.json` |

Telegram bot settings and the bot token are configured in the superadmin UI and stored in the database, not in `.env`.

## License

MIT License — see [LICENSE](LICENSE).

## Contributing

Contributions are welcome. See [CONTRIBUTIONS.md](CONTRIBUTIONS.md) for setup and workflow details.

- [Report a bug](https://github.com/AxissXs/Vellum/issues/new)
- [Request a feature](https://github.com/AxissXs/Vellum/issues/new)
- [Open roadmap](TODO.md)
- [Agent instructions](AGENTS.md)
