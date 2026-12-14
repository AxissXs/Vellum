export default function ApiDocsPage() {
  return (
    <div className="min-h-screen bg-surface-page text-text-primary">
      <div className="max-w-4xl mx-auto px-6 py-12">
        <h1 className="text-3xl font-bold mb-2">Vellum API Reference</h1>
        <p className="text-text-dim mb-8">
          Selected reference for common Vellum REST API integrations. Protected routes shown here accept a session cookie; [Token] marks routes that also accept Bearer tokens. This page and the machine-readable spec are not an exhaustive inventory of every application route.
        </p>

        <div className="space-y-8">
          <section>
            <h2 className="text-xl font-semibold mb-3 text-text-primary">Authentication</h2>
            <div className="bg-surface-card/50 border border-border-subtle rounded-lg p-4 space-y-3">
              <div>
                <h3 className="font-medium text-text-primary">Session Cookie</h3>
                <p className="text-sm text-text-dim">Login via <code className="bg-overlay-10 px-1 rounded">POST /api/auth/login</code> to receive a <code className="bg-overlay-10 px-1 rounded">tf_session</code> cookie. All subsequent requests are authenticated automatically.</p>
              </div>
              <div>
                <h3 className="font-medium text-text-primary">Bearer Token [Token]</h3>
                <p className="text-sm text-text-dim">Create a token in Settings → API Tokens. Include it in the <code className="bg-overlay-10 px-1 rounded">Authorization</code> header:</p>
                <pre className="bg-surface-strong/50 border border-border-subtle rounded p-3 mt-2 text-sm font-mono text-text-muted">
{`Authorization: Bearer vellum_a1b2c3d4e5f67890`}
                </pre>
                <p className="text-sm text-text-dim mt-2">A token authenticates as its creator; tokens do not have per-token permission scopes. Resource access is still route-specific. Revoke a token at any time from Settings.</p>
              </div>
            </div>
            <p className="text-sm text-text-dim mt-3">Bearer authentication is endpoint-specific: task list/create/update/delete, comment list/create, and all `/api/agent/*` endpoints accept tokens. Core `/api/projects*` and `/api/milestones/*` routes, `/api/tasks/search`, `/api/projects/search`, comment update/delete, and `/api/tokens*` currently require a session cookie.</p>
            <p className="text-sm text-text-dim mt-2">Authentication and project visibility are separate checks; per-resource access checks vary by route. Use task and project IDs returned to your authenticated account and do not assume a session or token grants access to every ID.</p>
            <p className="text-sm text-text-dim mt-2">Known visibility limitations remain: list/search filters currently include removed team memberships, and task list/search routes do not exclude tasks in soft-deleted projects. Some ID-based task/comment actions also do not check parent-project access consistently. Do not treat a returned ID as authorization for every action.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3 text-text-primary">Tasks</h2>
            <div className="space-y-3">
              <Endpoint method="GET" path="/api/tasks" description="List tasks (visibility-filtered). Query: projectId, status, assigneeId" token />
              <Endpoint method="GET" path="/api/tasks/search?q=..." description="Search tasks by title/description (visibility-filtered; session cookie only). Query: q (min 2 chars), projectId, status, limit" />
              <Endpoint method="POST" path="/api/tasks" description="Create a task in a project you have access to. Body: title (required), projectId (required), description, priority, status, assigneeId, dueDate" token />
              <Endpoint method="PATCH" path="/api/tasks/:id" description="Update a task. Body: title, description, status, priority, assigneeId, dueDate, position" token />
              <Endpoint method="DELETE" path="/api/tasks/:id" description="Soft-delete a task" token />
            </div>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3 text-text-primary">Agent Endpoints</h2>
            <p className="text-sm text-text-dim mb-3">Optimized for programmatic/agent use. Bearer tokens are recommended; these handlers also accept a session cookie.</p>
            <div className="space-y-3">
              <Endpoint method="GET" path="/api/agent/tasks" description="List tasks with project info (visibility-filtered). Query: projectId, status, assigneeId" token />
              <Endpoint method="GET" path="/api/agent/tasks/search?q=..." description="Search tasks by title/description (visibility-filtered). Query: q (min 2 chars), projectId, status, limit" token />
              <Endpoint method="POST" path="/api/agent/tasks" description="Create a task in a project you have access to. Body: title (required), projectId (required), description, priority, status, assigneeId, dueDate" token />
              <Endpoint method="PATCH" path="/api/agent/tasks/:id" description="Update a task. Body: title, description, status, priority, assigneeId, dueDate, position" token />
              <Endpoint method="DELETE" path="/api/agent/tasks/:id" description="Soft-delete a task" token />
              <Endpoint method="POST" path="/api/agent/tasks/:id/claim" description="Claim a task (assign to self + set in_progress)" token />
              <Endpoint method="POST" path="/api/agent/tasks/:id/status" description="Update task status. Body: status (required)" token />
              <Endpoint method="POST" path="/api/agent/tasks/:id/comment" description="Add a comment. Body: content (required)" token />
              <Endpoint method="GET" path="/api/agent/projects" description="List accessible projects with task counts (visibility-filtered)" token />
              <Endpoint method="GET" path="/api/agent/projects/search?q=..." description="Search projects by name/description (visibility-filtered). Query: q (min 2 chars), limit" token />
            </div>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3 text-text-primary">Tokens</h2>
            <div className="space-y-3">
              <Endpoint method="GET" path="/api/tokens" description="List your API tokens" />
              <Endpoint method="POST" path="/api/tokens" description="Create a new token. Body: name (required), expiresInDays" />
              <Endpoint method="DELETE" path="/api/tokens/:id" description="Revoke a token" />
            </div>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3 text-text-primary">Projects</h2>
            <div className="space-y-3">
              <Endpoint method="GET" path="/api/projects" description="List projects (visibility-filtered; session cookie only). Query: archived" />
              <Endpoint method="GET" path="/api/projects/search?q=..." description="Search projects by name/description (visibility-filtered; session cookie only). Query: q (min 2 chars), limit" />
              <Endpoint method="POST" path="/api/projects" description="Create a project (session cookie only). Body: name (required), description, color, icon, visibility, teamIds" />
              <Endpoint method="GET" path="/api/projects/:id" description="Get a project by ID (visibility-filtered; session cookie only)" />
              <Endpoint method="PATCH" path="/api/projects/:id" description="Update a project (session cookie only). Body: name, description, color, icon, visibility, teamIds, archived, status, health, goal, keyResults, risks, startDate, targetDate" />
              <Endpoint method="DELETE" path="/api/projects/:id" description="Soft-delete a project (session cookie only)" />
              <Endpoint method="GET" path="/api/projects/:id/milestones" description="List milestones for a project (session cookie only)" />
              <Endpoint method="POST" path="/api/projects/:id/milestones" description="Create a milestone (session cookie only). Body: title (required), description, status, dueDate, ownerId" />
              <Endpoint method="PATCH" path="/api/milestones/:id" description="Update a milestone (session cookie only)" />
              <Endpoint method="DELETE" path="/api/milestones/:id" description="Soft-delete a milestone (session cookie only)" />
            </div>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3 text-text-primary">Comments</h2>
            <div className="space-y-3">
              <Endpoint method="GET" path="/api/comments?taskId=:id" description="List comments for a task" token />
              <Endpoint method="POST" path="/api/comments" description="Add a comment. Body: content, taskId, parentId (optional)" token />
              <Endpoint method="PATCH" path="/api/comments/:id" description="Edit a comment (author only; session cookie only)" />
              <Endpoint method="DELETE" path="/api/comments/:id" description="Soft-delete a comment (author only; session cookie only)" />
            </div>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3 text-text-primary">Machine-Readable Specs</h2>
            <div className="bg-surface-card/50 border border-border-subtle rounded-lg p-4 space-y-2">
              <p className="text-sm text-text-dim">
                <code className="bg-overlay-10 px-1 rounded">GET /api/docs</code> — OpenAPI 3.0.3 JSON subset; authentication is listed per operation
              </p>
              <p className="text-sm text-text-dim">
                <code className="bg-overlay-10 px-1 rounded">GET /api/docs/postman</code> — Postman Collection v2.1.0 sample; task/agent requests use Bearer auth and token management uses a session cookie
              </p>
            </div>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3 text-text-primary">Error Responses</h2>
            <div className="bg-surface-card/50 border border-border-subtle rounded-lg p-4">
              <pre className="text-sm font-mono text-text-muted">
{`{ "error": "Unauthorized" }   // 401
{ "error": "Forbidden" }      // 403
{ "error": "Not found" }      // 404
{ "error": "Validation..." }  // 400`}
              </pre>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

function Endpoint({ method, path, description, token }: {
  method: string;
  path: string;
  description: string;
  token?: boolean;
}) {
  const methodColors: Record<string, string> = {
    GET: "bg-emerald-500/15 text-emerald-400 border-emerald-500/20",
    POST: "bg-blue-500/15 text-blue-400 border-blue-500/20",
    PATCH: "bg-amber-500/15 text-amber-400 border-amber-500/20",
    DELETE: "bg-red-500/15 text-red-400 border-red-500/20",
  };

  return (
    <div className="bg-surface-card/50 border border-border-subtle rounded-lg p-3">
      <div className="flex items-center gap-2 mb-1">
        <span className={`text-xs font-mono font-bold px-2 py-0.5 rounded border ${methodColors[method] || ""}`}>
          {method}
        </span>
        <code className="text-sm font-mono text-text-primary">{path}</code>
        {token && (
          <span className="text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded border bg-brand-500/15 text-brand-400 border-brand-500/20">
            Token
          </span>
        )}
      </div>
      <p className="text-sm text-text-dim ml-16">{description}</p>
    </div>
  );
}
