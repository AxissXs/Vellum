# Contributing to Vellum

Thanks for helping improve Vellum. This guide covers local setup, coding conventions, and review expectations.

## Quick Start

```bash
git clone https://github.com/AxissXs/Vellum.git
cd Vellum
bun install
cp .env.example .env
# Set DATABASE_URL; set DIRECT_DATABASE_URL if migrations need a separate connection.
bun run db:migrate
bun run dev
```

For a disposable demo database, `bun run db:seed` loads the full demo dataset. **The seed script deletes all existing users, teams, projects, tasks, comments, team memberships, and activity logs before inserting demo data; never run it where you need to preserve data.** See [README.md](README.md) for demo accounts and configuration details.

## Workflow

### 1. Find or create an issue

- Check [TODO.md](TODO.md) for open work and [DONE.md](DONE.md) for shipped features.
- Search existing [issues](https://github.com/AxissXs/Vellum/issues) before opening a new one.
- For substantial work, discuss the approach before implementation.

### 2. Work on a topic branch

The repository currently uses `master` as its base branch. In a managed coding environment, keep using the branch provided to you; otherwise, create a topic branch from the repository's current default branch and open a pull request back to that branch. Do not assume a `dev` branch exists.

```bash
git checkout -b docs/api-errors
```

### 3. Follow project conventions

- **TypeScript:** strict mode is enabled; prefer explicit types and avoid introducing `any`.
- **React/Next.js:** Server Components by default; use `'use client'` only when browser interactivity is needed; use the `@/` alias.
- **Database:** edit `src/db/schema.ts`, run `bun run db:generate`, and include the generated migration and metadata. Apply migrations only to a database you intend to update.
- **Styling:** use Tailwind utilities and semantic theme tokens; dark mode is class-based via `.dark`.
- **Activity/audit:** entity-changing API routes should write an activity log after a successful mutation. Authentication and session events may use the dedicated `user_sessions` history where appropriate.
- **Optimistic UI:** follow the React Query snapshot → optimistic update → rollback on error → invalidate pattern. `src/hooks/useComments.ts` is a useful reference.

### 4. Run local checks

```bash
bun run lint
bun run typecheck
bun run test:mcp   # focused MCP tests; not a full API/database/UI suite
bun run build
```

The MCP server is the only area with an automated test suite today. There is no checked-in CI workflow, so do not assume these commands run automatically on pull requests.

### 5. Commit and submit a pull request

Use conventional commit messages such as `docs(api): clarify token authentication` or `fix(auth): clear stale session cookies`. Common types include `feat`, `fix`, `docs`, `style`, `refactor`, `test`, `chore`, `perf`, and `db`.

In the pull request:

- Explain the change and its user impact.
- Link a related issue when one exists.
- Include screenshots for visual changes.
- Note which local checks you ran.
- Update documentation when behavior, configuration, routes, or project structure changes.

Version bumps and changelog entries belong to release work; ordinary feature branches do not need to bump the package version unless a maintainer requests it.

## Documentation

Update these files when relevant:

- `README.md` — setup, features, environment variables, deployment
- `STRUCTURE.md` — source layout, schema, route inventory, data flow
- `TODO.md` / `DONE.md` — pending and completed work
- `AGENTS.md` — agent-specific conventions and workflows
- `CHANGELOG.md` — release notes, including an `[Unreleased]` section when appropriate

## Questions

- [GitHub Discussions](https://github.com/AxissXs/Vellum/discussions)
- Open an issue with the `question` label
