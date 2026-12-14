# API Resource Access and Visibility Audit

> **Priority:** High
> **Status:** In progress — list/search fixes landed on 2026-12-14; ID-based checks and route tests remain
> **Estimated complexity:** Medium
> **Depends on:** Existing session/Bearer authentication, `src/lib/project-access.ts`, and `src/lib/project-visibility.ts`
> **Blocks:** Treating ID-based task/comment routes as consistently access-controlled

---

## Overview

Complete the project-access review for list/search and ID-based task/comment endpoints. Authentication identifies the caller; it does not prove access to every resource ID. The list/search issues below have been fixed in the current branch. Several ID-based mutation/read handlers still have project-visibility and soft-delete gaps.

These findings were checked against the source on 2026-12-14. The completed [API visibility fixes plan](api-visibility-and-search.md) covered a specific route set; it was not an exhaustive authorization audit.

## Resolved in the current branch

- `getTeamVisibleProjectIds()` in `src/lib/project-visibility.ts` now filters `teamMembers.deletedAt IS NULL`, so soft-deleted memberships no longer grant team visibility through the shared list filter.
- `/api/tasks`, `/api/tasks/search`, `/api/agent/tasks`, and `/api/agent/tasks/search` now exclude tasks whose parent project has been soft-deleted.
- These changes preserve each route's existing cookie/Bearer authentication behavior. Focused database-backed route tests are still needed to prove the visibility behavior end to end.

## Verified current gaps

### ID-based task and comment routes

- `POST /api/agent/tasks/[id]/claim` authenticates the caller and checks that the task is live, but does not check access to its parent project before changing assignee/status.
- `POST /api/agent/tasks/[id]/status` authenticates and checks for a live task, but does not check access to its parent project before updating it.
- `GET` and `POST /api/comments` authenticate using a session or Bearer token, but do not verify access to the parent task's project. The GET handler filters deleted comments, not deleted/inaccessible parent tasks; the POST handler validates the body and reply relationship but not parent-project access.
- `PATCH` and `DELETE /api/comments/[id]` require the comment author, but do not re-check access to the parent task/project or whether the parent task is still live.

By contrast, task create/update/delete handlers and `POST /api/agent/tasks/[id]/comment` call `getAccessibleProject()` for the parent project. Verify the current implementation again before changing those handlers.

The in-repository MCP server intentionally omits `claim`, the standalone status route, general `/api/comments*` routes, delete tools, and ID-based `get_task`/`get_project` tools. Its create/update/comment operations call the existing agent handlers that check parent-project access; this does not fix the underlying HTTP gaps above.

## Desired behavior

- Before reading or mutating a task/comment by ID, confirm the task exists, is not soft-deleted, and its parent project is accessible to the authenticated user.
- For comment operations, resolve the parent task and apply those checks before returning, creating, editing, or soft-deleting a comment.
- Use a consistent not-found response for missing, deleted, or inaccessible resources so endpoints do not disclose private IDs.
- Preserve cookie and Bearer authentication only on routes that currently support both; do not broaden token support as a side effect.
- Keep activity logging, actor attribution, notification, and Pusher behavior unchanged apart from rejecting unauthorized requests before side effects.

## Suggested remaining route changes

1. Apply parent-project access checks to the agent `claim` and `status` handlers.
2. Apply parent-task/project checks to comment collection list/create and comment ID edit/delete handlers; reject comments attached to deleted tasks.
3. Keep the existing route authentication support unchanged.

## Acceptance criteria

- [x] Team-project visibility is derived only from active memberships (`team_members.deleted_at IS NULL`).
- [x] Task list/search endpoints exclude tasks whose parent project is soft-deleted.
- [ ] ID-based task and comment actions are allowed only when the parent project is visible and the task is live.
- [ ] Behavior is consistent for session-cookie and Bearer auth on token-enabled routes.
- [ ] Missing, deleted, and inaccessible resources have a consistent non-disclosing response.
- [ ] Database-backed tests cover visibility levels, removed memberships, soft-deleted projects/tasks/comments, and a caller who knows a hidden UUID.
- [ ] Authorized activity attribution and notification/realtime behavior remains unchanged.
- [ ] Run lint/typecheck/build and add focused route tests.
