# Vellum Roadmap

Last reviewed: 2026-12-14. This file lists **open work only**; shipped work is recorded in [DONE.md](DONE.md). Detailed plans under `TODO/` are active unless explicitly marked as historical.

## Priority: High

- [ ] **Role & Permission Manager** — Replace the fixed three-role model with editable roles and enforced granular permissions.
  > Plan: [TODO/role-permission-manager.md](TODO/role-permission-manager.md)

  Current roles are `superadmin`, `admin`, and `member`. The superadmin permission matrix is informational; role checks are still enforced through fixed role checks and some inline checks.

- [ ] **Customizable Kanban columns** — Support per-project columns and extract shared board components.
  > Plan: [TODO/kanban-custom-columns.md](TODO/kanban-custom-columns.md)

  Both boards currently use the same five hard-coded statuses (`backlog`, `todo`, `in_progress`, `review`, `done`).

- [ ] **Reorganize AI-agent documentation** — Split the root agent guidance and architecture material into focused docs under `docs/agents/`, with `AGENTS.md` as a concise index. Remove duplication during the move.

- [ ] **File attachments** — Add task/project attachments with storage-provider integration, metadata, and previews.

- [ ] **Email notifications** — Implement an email provider and templates. The `notifications.email` feature flag and preference field exist, but email delivery is not implemented.

- [ ] **Notification suppression controls** — Let users skip notifications for an individual task update, assignment, comment, or bulk action.

- [ ] **Record notification decisions** — Add audit details for notifications sent, skipped by user/preference, or failed, including channels where appropriate.

- [ ] **Milestone timeline and progress views** — Basic project milestone create/update/delete UI and status/progress summaries exist. Add a timeline or Gantt-style view and richer progress tracking.

- [ ] **Unified search and filters** — Task and project search API endpoints exist, and the global Kanban has a local title/description filter. Add cross-application search (including users), richer filters, and saved filters.

- [ ] **Assignee avatars outside the Kanban cards** — Kanban cards have a single-assignee picker that displays initials; the task list shows assignee names. Render actual avatar images with initials fallback and show the assignee visually in task lists. The current schema supports one assignee per task.

- [ ] **Caching layer** — Add a Redis/Upstash cache with safe invalidation and pass-through behavior when unavailable.
  > Plan: [TODO/caching.md](TODO/caching.md)

  Feature flags are already implemented; add a `performance.caching` flag if caching is made an optional feature.

- [ ] **Complete API resource-visibility audit** — List/search filters now ignore soft-deleted team memberships, and task list/search excludes tasks in soft-deleted projects. ID-based access remains inconsistent on `/api/agent/tasks/[id]/claim`, `/api/agent/tasks/[id]/status`, and `/api/comments*`; add consistent parent access/soft-delete checks and route tests.
  > Plan: [TODO/api-access-audit.md](TODO/api-access-audit.md)

## Priority: Low

- [ ] **Project notes** — `project_notes` exists in the database schema, but project-note API/UI, rich-text editing, and version history are not implemented.
- [ ] **Activity feed improvements** — Add filters, pagination, and realtime updates to the regular activity page (currently a recent-activity list). The superadmin audit view already has its own filters, pagination, detail modal, and export.
- [ ] **User profiles** — Add self-service profile editing, avatar upload, and optional two-factor authentication. Password changes are already available in Settings.
- [ ] **Advanced reporting** — Extend the dashboard's current counts and completion metric with velocity, burndown, workload charts, and export.
- [ ] **Responsive-design audit** — Improve smaller-screen navigation, Kanban touch interactions, and other mobile layouts.
- [ ] **Changelog automation** — `CHANGELOG.md` is maintained manually today; explore generating release notes from merged work.
- [ ] **Limited-feature mobile mode** — Consider dedicated mobile-first routes for messages, notifications, and key stats, plus a PWA manifest and offline behavior.
- [ ] **API rate limiting** — Add per-user/IP limits and a documented response policy. Rate limiting is not currently implemented.
- [ ] **Audit coverage review** — Ensure all relevant entity mutations and security-sensitive actions are consistently represented in the audit history. In `POST /api/teams/[id]/members`, creating/removing a membership is logged, but updating an existing member's role, allocation, responsibilities, or team-lead assignment returns without an activity log. Audit filtering, snapshots, and CSV export already exist; login history is stored separately in `user_sessions`.

## Technical Debt

- [ ] **Expand automated test coverage** — A focused `node:test` suite now covers the in-repository MCP server. Add broader unit/integration coverage and an E2E strategy for auth, API routes, database utilities, and UI flows.
- [ ] **Tighten TypeScript checks** — `strict` is already enabled. Evaluate `noUncheckedIndexedAccess` and `exactOptionalPropertyTypes`, then address resulting errors.
- [ ] **Error boundaries** — Add page/component error boundaries and decide on error reporting.
- [ ] **Consistent loading states** — Standardize skeletons, Suspense boundaries, and async feedback.
- [ ] **Accessibility audit** — Review semantic markup, focus behavior, labels, keyboard interaction, and color contrast against WCAG 2.1 AA.
- [ ] **Additional database indexes** — Migration `0018` adds baseline indexes for common queries. Profile real workloads before adding further composite or partial indexes.
- [ ] **Self-hosted installation guide and scripts** — Document Docker and bare-metal deployment, environment configuration, updates, and troubleshooting.
  > Plan: [TODO/install-docs.md](TODO/install-docs.md)
- [ ] **Multi-provider PostgreSQL validation** — The runtime uses the standard `pg` driver, but provider guidance and a tested compatibility matrix are still needed.
  > Plan: [TODO/multi-db.md](TODO/multi-db.md)
- [ ] **Setup and update flow** — Separate system/demo seeding and provide a safe way to report and apply runtime schema updates for installations without CLI access.
  > Plan: [TODO/setup-and-update.md](TODO/setup-and-update.md)

## New Feature Ideas

- [ ] Time tracking and reports
- [ ] Recurring tasks
- [ ] Task dependencies
- [ ] Outgoing webhooks
- [ ] Slack/Discord notifications
- [ ] Calendar view
- [ ] JSON/CSV export and import
- [ ] Internationalization
- [ ] Public read-only project views
- [ ] VS Code extension for task management and workload tracking
  > Plan: [TODO/vscode-extension.md](TODO/vscode-extension.md)
  > Status: Long-term idea; separate repository once the required APIs are ready.

## Completed Plans Retained for Reference

These detailed documents describe work that has shipped. Their pre-implementation notes are historical; see [DONE.md](DONE.md) and the current source for behavior.

- [TODO/api-tokens.md](TODO/api-tokens.md)
- [TODO/api-visibility-and-search.md](TODO/api-visibility-and-search.md)
- [TODO/mcp-server.md](TODO/mcp-server.md)
- [TODO/audit-log-improvements.md](TODO/audit-log-improvements.md)
- [TODO/feature-flags.md](TODO/feature-flags.md)
- [TODO/soft-delete-system.md](TODO/soft-delete-system.md)
- [TODO/telegram-bot-integration.md](TODO/telegram-bot-integration.md)

## Adding a Task

Keep the roadmap focused on unfinished work. Complex tasks should have a dedicated `TODO/<task-name>.md` plan covering overview, current implementation, schema/API/UI changes, migration steps, and acceptance criteria. Avoid duplicating shipped work; update `DONE.md` when a task is completed.

Example entry:

```markdown
- [ ] **Task title** — Short description.
  > Plan: `TODO/task-name.md`

  - Concrete subtask
  - Acceptance criteria: observable definition of done
```
