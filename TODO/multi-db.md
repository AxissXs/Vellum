# Multi-Database Provider Support

> **Priority:** Low
> **Status:** Pending
> **Estimated complexity:** Small
> **Depends on:** Nothing
> **Blocks:** None

---

## Overview

The runtime database code already uses the standard PostgreSQL `pg` driver and Drizzle's PostgreSQL adapter. Neon is the provider shown in some existing setup guidance, but Vellum does not use a Neon-only database client. This task is to verify and document compatibility with other PostgreSQL providers, identify any real connection/migration differences, and add configuration only where testing shows it is needed.

The goal is: **support standard PostgreSQL providers with no provider-specific application changes wherever possible.** Only connection strings, pooling, SSL, or operational procedures should differ.

## Current State (reviewed 2026-12-14)

- `src/db/index.ts` creates a standard `pg.Pool` from `DATABASE_URL`; there is no Neon-specific pool package.
- `DATABASE_URL` is not parsed or validated as a Neon URL by application code. `.env.example` uses a generic PostgreSQL runtime URL and notes that Neon direct migration URLs are usually non-pooler.
- `DIRECT_DATABASE_URL` is optional for Drizzle Kit; `drizzle.config.ts` falls back to `DATABASE_URL`.
- The pool has no `DATABASE_POOL_MAX` setting yet.
- There is no checked-in provider compatibility matrix, connectivity-check command, or evidence of migrations tested across multiple providers.
- No provider-specific SQL behavior has been identified yet; confirm with test runs before adding compatibility code.

## What Needs to Change

### 1. Environment Variables

Rename env vars to be provider-agnostic:

```bash
# BEFORE (Neon-specific)
DATABASE_URL=postgres://...-pooler.neon.tech/...
DIRECT_DATABASE_URL=postgres://....neon.tech/...

# AFTER (provider-agnostic)
DATABASE_URL=postgres://host:port/db?sslmode=require
# Optional: if your provider needs a separate direct connection for migrations
MIGRATE_DATABASE_URL=postgres://host:port/db?sslmode=require
```

Keep backward compatibility: if `DATABASE_URL` is set but `MIGRATE_DATABASE_URL` is not, use `DATABASE_URL` for both runtime and migrations.

### 2. Drizzle Configuration

Update `drizzle.config.ts` to use `MIGRATE_DATABASE_URL` (or fallback to `DATABASE_URL`):

```ts
// drizzle.config.ts
export default defineConfig({
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    url: process.env.MIGRATE_DATABASE_URL || process.env.DATABASE_URL!,
  },
});
```

### 3. Connection Pool (`src/db/index.ts`)

The existing provider-neutral `pg.Pool` pattern:
```ts
const pool = globalThis.__arenaNextJsPostgresqlPool ?? new Pool({ connectionString: process.env.DATABASE_URL });
```

This already works with any PostgreSQL because `pg.Pool` is standard. However, we should:
- Add support for `sslmode=require` from the connection string
- Support `max` pool size configuration via env var
- Document that pooling is handled by `pg.Pool` and works with any Postgres

```ts
// Add to .env.example
DATABASE_URL=postgresql://user:pass@localhost:5432/vellum
# For providers that require SSL:
# DATABASE_URL=postgresql://user:pass@host:5432/vellum?sslmode=require
DATABASE_POOL_MAX=20
```

### 4. Provider-Specific Notes

Add a section to the install docs documenting known provider quirks:

| Provider | Notes |
|----------|-------|
| **Neon** | Use `-pooler` for runtime, non-pooler for migrations. SSL required. |
| **Local Postgres** | No SSL. Set `sslmode=disable` or omit SSL params. |
| **AWS RDS** | SSL recommended. May need `sslmode=require`. |
| **Supabase** | Use connection pooler URL for app, direct URL for migrations. |
| **DigitalOcean** | Managed Postgres, SSL required. Standard connection string. |
| **Docker Postgres** | No SSL internally. Map port 5432. |

### 5. Validation & Testing

- Add a `db:check` script that validates the connection on startup
- Test migrations against: local Postgres, Neon, and one other provider (e.g., Supabase or Docker)
- Document any migration incompatibilities

### 6. Documentation

Update `docs/INSTALL.md` (from `TODO/install-docs.md`) with database provider selection during install:

```bash
# Install script prompt:
? Choose your database provider:
  > Neon (serverless)
    Local PostgreSQL (Docker)
    Local PostgreSQL (native)
    AWS RDS
    Supabase
    Other (manual config)
```

## Files to Modify

| File | Change |
|------|--------|
| `.env.example` | Rename `DIRECT_DATABASE_URL` → `MIGRATE_DATABASE_URL`, add provider-agnostic examples, document `DATABASE_POOL_MAX` |
| `drizzle.config.ts` | Use `MIGRATE_DATABASE_URL` with fallback to `DATABASE_URL` |
| `src/db/index.ts` | Support `DATABASE_POOL_MAX` env var, document that any Postgres works |
| `README.md` | Already states the app uses standard PostgreSQL; add provider-specific notes only after compatibility testing |
| `docs/INSTALL.md` | Add database provider selection and per-provider connection notes |
| `scripts/install.sh` | Add database provider prompt and generate appropriate connection strings |

## Files to Create

| File | Purpose |
|------|---------|
| `scripts/db-check.ts` | Validation script that tests DB connectivity and prints provider info |

## Acceptance Criteria

- [ ] `.env.example` uses provider-agnostic names (`MIGRATE_DATABASE_URL`)
- [ ] `drizzle.config.ts` works with any PostgreSQL provider
- [ ] `src/db/index.ts` connection pool works with local Postgres, Neon, and at least one other provider
- [ ] Install script prompts for database provider and generates correct connection strings
- [ ] Documentation lists tested providers and any known quirks
- [ ] Existing Neon users are not broken (backward compatibility: `DATABASE_URL` without `MIGRATE_DATABASE_URL` still works)
- [ ] `bun run lint`, `bun run typecheck`, `bun run build` all pass
- [ ] Migrations tested on local Postgres (Docker) and at least one cloud provider
