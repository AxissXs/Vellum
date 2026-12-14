export default function AgentDocsPage() {
  return (
    <div className="min-h-screen bg-surface-page text-text-primary">
      <div className="max-w-4xl mx-auto px-6 py-12">
        <h1 className="text-3xl font-bold mb-2">Connecting AI Agents to Vellum</h1>
        <p className="text-text-dim mb-8">
          Connect AI coding assistants, custom agents, and automation tools to Vellum&apos;s REST API or the in-repository stdio MCP server. The MCP server runs from a Vellum source checkout and is not a separately published npm package.
        </p>

        <div className="space-y-8">
          <section>
            <h2 className="text-xl font-semibold mb-3">1. Create an API Token</h2>
            <ol className="list-decimal list-inside space-y-2 text-sm text-text-secondary">
              <li>Log in to Vellum and go to <strong>Settings</strong></li>
              <li>Scroll to the <strong>API Tokens</strong> section</li>
              <li>Enter a name (e.g., &quot;Cursor Agent&quot;, &quot;GitHub Actions&quot;)</li>
              <li>Optionally set an expiry (30d, 90d, 1y, or never)</li>
              <li>Click <strong>Create Token</strong></li>
              <li><strong>Copy the token immediately</strong> — it won&apos;t be shown again</li>
            </ol>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">2. Authenticate</h2>
            <p className="text-sm text-text-secondary mb-3">
              Include the token in the <code className="bg-overlay-10 px-1 rounded">Authorization</code> header:
            </p>
            <pre className="bg-surface-strong/50 border border-border-subtle rounded p-4 text-sm font-mono text-text-muted">
{`curl -H "Authorization: Bearer vellum_your_token_here" \\
     https://your-vellum-instance.com/api/agent/tasks`}
            </pre>
            <p className="text-sm text-text-dim mt-3">
              Every endpoint under <code className="bg-overlay-10 px-1 rounded">/api/agent/</code> accepts a session cookie or Bearer token. Bearer support is not global for other API routes; see <code className="bg-overlay-10 px-1 rounded">/docs/api</code> for endpoint-specific support.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">3. Available Agent Endpoints</h2>
            <div className="space-y-3">
              <EndpointCard
                method="GET"
                path="/api/agent/tasks"
                description="List live tasks using the project-visibility filter; soft-deleted parent projects are excluded"
                params="Query: projectId, status, assigneeId (all optional)"
              />
              <EndpointCard
                method="GET"
                path="/api/agent/tasks/search?q=..."
                description="Search live tasks by title or description using the project-visibility filter; soft-deleted parent projects are excluded"
                params="Query: q (required, min 2 chars), projectId, status, limit (max 50)"
              />
              <EndpointCard
                method="POST"
                path="/api/agent/tasks"
                description="Create a task in a project you have access to"
                body={'{ "title": "Fix login bug", "projectId": "uuid", "priority": "high" }'}
              />
              <EndpointCard
                method="PATCH"
                path="/api/agent/tasks/:id"
                description="Update a task (title, description, status, priority, assigneeId, dueDate, position)"
                body={'{ "status": "in_progress", "priority": "high" }'}
              />
              <EndpointCard
                method="DELETE"
                path="/api/agent/tasks/:id"
                description="Soft-delete a task"
              />
              <EndpointCard
                method="POST"
                path="/api/agent/tasks/:id/claim"
                description="Claim a task — assigns it to you and sets status to In Progress"
              />
              <EndpointCard
                method="POST"
                path="/api/agent/tasks/:id/status"
                description="Move a task to a different status"
                body={'{ "status": "review" }'}
              />
              <EndpointCard
                method="POST"
                path="/api/agent/tasks/:id/comment"
                description="Add a progress comment to a task"
                body={'{ "content": "Fixed the bug, all tests passing" }'}
              />
              <EndpointCard
                method="GET"
                path="/api/agent/projects"
                description="List visible, non-archived projects using the project-visibility filter"
              />
              <EndpointCard
                method="GET"
                path="/api/agent/projects/search?q=..."
                description="Search projects by name or description using the project-visibility filter; archived projects may also appear"
                params="Query: q (required, min 2 chars), limit (max 50)"
              />
            </div>
            <p className="text-sm text-text-dim mt-3">
              List/search filters now ignore soft-deleted team memberships, and task list/search routes exclude tasks in soft-deleted projects. ID-based access is still inconsistent: the claim and status handlers and general <code className="bg-overlay-10 px-1 rounded">/api/comments*</code> routes do not consistently check parent-project visibility. The MCP server does not expose those routes; its task create/update and agent task-comment tools use handlers that check project access. A token identifies its owner but has no per-token scopes, so do not treat a valid token or returned ID as authorization for every action.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">4. Workflow Examples</h2>

            <div className="space-y-4">
              <WorkflowExample
                title="Update a visible task and report progress"
                steps={[
                  "GET /api/agent/tasks?status=todo — find visible tasks",
                  "PATCH /api/agent/tasks/:id — set assigneeId and status after choosing a task",
                  "Start working on the task locally",
                  "POST /api/agent/tasks/:id/comment — report progress (checks parent-project access)",
                  "PATCH /api/agent/tasks/:id — move it to review when done",
                ]}
              />

              <WorkflowExample
                title="Search for specific work"
                steps={[
                  "GET /api/agent/tasks/search?q=auth — find tasks related to auth",
                  "GET /api/agent/projects/search?q=backend — find backend projects",
                  "GET /api/agent/tasks?projectId=X&status=todo — list todos in a project",
                ]}
              />

              <WorkflowExample
                title="Check what needs to be done"
                steps={[
                  "GET /api/agent/projects — list your projects",
                  "GET /api/agent/tasks?projectId=X&status=todo — find todo tasks in a project",
                  "GET /api/agent/tasks?projectId=X&status=in_progress — check what's in progress",
                ]}
              />

              <WorkflowExample
                title="Update multiple tasks after a batch operation"
                steps={[
                  "PATCH /api/agent/tasks/:id1 — move task 1 to done (checks parent-project access)",
                  "PATCH /api/agent/tasks/:id2 — move task 2 to done (checks parent-project access)",
                  "POST /api/agent/tasks/:id3/comment — add a summary comment",
                ]}
              />
            </div>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">5. Use the in-repository MCP server</h2>

            <div className="bg-surface-card/50 border border-border-subtle rounded-lg p-4 space-y-3">
              <p className="text-sm text-text-secondary">
                The Vellum source checkout includes a local <code className="bg-overlay-10 px-1 rounded">stdio</code> MCP server. It is not a separately published npm package and does not open a network listener. From the repository root, install dependencies with <code className="bg-overlay-10 px-1 rounded">npm install</code> (or <code className="bg-overlay-10 px-1 rounded">bun install</code>); run it with Node.js 20.9+.
              </p>
              <p className="text-sm text-text-dim">
                Add a server entry to your MCP client configuration and replace the repository path, instance URL, and token. It launches Node with the repository&apos;s local <code className="bg-overlay-10 px-1 rounded">tsx</code> CLI directly so package-manager banner text cannot corrupt the stdio protocol. The base URL is the instance origin without <code className="bg-overlay-10 px-1 rounded">/api</code>; remote instances must use HTTPS. Keep the token in the MCP client&apos;s local secret/configuration store and do not commit it.
              </p>
              <pre className="bg-surface-strong/50 border border-border-subtle rounded p-3 text-sm font-mono text-text-muted">
{`{
  "mcpServers": {
    "vellum": {
      "command": "node",
      "args": [
        "/absolute/path/to/Vellum/node_modules/tsx/dist/cli.mjs",
        "/absolute/path/to/Vellum/scripts/vellum-mcp.ts"
      ],
      "env": {
        "VELLUM_BASE_URL": "https://your-vellum-instance.example",
        "VELLUM_API_TOKEN": "vellum_your_token_here"
      }
    }
  }
}`}
              </pre>

              <h3 className="font-medium text-text-primary pt-2">Available MCP tools</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead><tr className="border-b border-border-subtle text-text-dim"><th className="py-2 pr-3">Tool</th><th className="py-2 pr-3">Behavior</th><th className="py-2">Vellum endpoint</th></tr></thead>
                  <tbody className="text-text-secondary">
                    <tr className="border-b border-border-subtle"><td className="py-2 pr-3 font-mono">list_tasks</td><td className="py-2 pr-3">List/filter tasks</td><td className="py-2 font-mono">GET /api/agent/tasks</td></tr>
                    <tr className="border-b border-border-subtle"><td className="py-2 pr-3 font-mono">search_tasks</td><td className="py-2 pr-3">Search task title/description; optional project, status, limit ≤ 50</td><td className="py-2 font-mono">GET /api/agent/tasks/search</td></tr>
                    <tr className="border-b border-border-subtle"><td className="py-2 pr-3 font-mono">create_task</td><td className="py-2 pr-3">Create a task in an accessible project</td><td className="py-2 font-mono">POST /api/agent/tasks</td></tr>
                    <tr className="border-b border-border-subtle"><td className="py-2 pr-3 font-mono">update_task</td><td className="py-2 pr-3">Update task fields; Vellum checks parent-project access</td><td className="py-2 font-mono">PATCH /api/agent/tasks/:id</td></tr>
                    <tr className="border-b border-border-subtle"><td className="py-2 pr-3 font-mono">add_task_comment</td><td className="py-2 pr-3">Add a comment to a live task in an accessible project</td><td className="py-2 font-mono">POST /api/agent/tasks/:id/comment</td></tr>
                    <tr className="border-b border-border-subtle"><td className="py-2 pr-3 font-mono">list_projects</td><td className="py-2 pr-3">List visible, non-archived projects</td><td className="py-2 font-mono">GET /api/agent/projects</td></tr>
                    <tr><td className="py-2 pr-3 font-mono">search_projects</td><td className="py-2 pr-3">Search visible projects; archived projects may appear</td><td className="py-2 font-mono">GET /api/agent/projects/search</td></tr>
                  </tbody>
                </table>
              </div>

              <p className="text-sm text-text-dim">
                The MCP process calls only these token-authenticated HTTP endpoints; it never connects to the database. There are no <code className="bg-overlay-10 px-1 rounded">get_task</code> or <code className="bg-overlay-10 px-1 rounded">get_project</code> tools because the API does not provide the corresponding ID-based GET routes. Claim/status and the general comment endpoints are also omitted because their current access checks are incomplete. The MCP server adds no permissions beyond Vellum&apos;s existing handlers, and API tokens have no per-token scopes.
              </p>
              <p className="text-sm text-text-dim">
                List/search filters ignore soft-deleted team memberships, and task list/search excludes tasks in soft-deleted projects. Remaining ID-based API access gaps are tracked in <code className="bg-overlay-10 px-1 rounded">TODO/api-access-audit.md</code>. Vellum does not currently implement API rate limiting.
              </p>

              <h3 className="font-medium text-text-primary pt-2">Use the REST API directly</h3>
              <pre className="bg-surface-strong/50 border border-border-subtle rounded p-3 text-sm font-mono text-text-muted">
{`export VELLUM_BASE_URL="https://your-vellum-instance.example"
export VELLUM_API_TOKEN="vellum_your_token_here"

# List visible tasks
curl -H "Authorization: Bearer $VELLUM_API_TOKEN" \\
     "$VELLUM_BASE_URL/api/agent/tasks"

# Update a task (the handler checks parent-project access)
curl -X PATCH -H "Authorization: Bearer $VELLUM_API_TOKEN" \\
     -H "Content-Type: application/json" \\
     -d '{ "status": "review" }' \\
     "$VELLUM_BASE_URL/api/agent/tasks/TASK_ID"`}
              </pre>
            </div>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">6. Error Handling</h2>
            <div className="bg-surface-card/50 border border-border-subtle rounded-lg p-4 space-y-2">
              <ErrorRow code="401" message="Unauthorized — missing or invalid session cookie or Bearer token" />
              <ErrorRow code="400" message="Bad request — a required field or query parameter is missing or invalid" />
              <ErrorRow code="404" message="Not found — the resource does not exist; visibility-filtered endpoints may also return this for inaccessible items" />
            </div>
            <p className="text-sm text-text-dim mt-3">API rate limiting is not currently implemented; this API does not define a 429 response policy.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">7. Activity Attribution</h2>
            <p className="text-sm text-text-secondary">
              Successful mutations through token-aware task and comment endpoints write activity entries with <code className="bg-overlay-10 px-1 rounded">actorType: &quot;agent&quot;</code> when authenticated by a Bearer token; cookie-authenticated mutations use <code className="bg-overlay-10 px-1 rounded">actorType: &quot;user&quot;</code>. Read requests are not activity entries, and not every application mutation route accepts tokens or records this attribution. Where available, these entries are visible in the superadmin audit UI.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}

function EndpointCard({ method, path, description, params, body }: {
  method: string;
  path: string;
  description: string;
  params?: string;
  body?: string;
}) {
  const methodColors: Record<string, string> = {
    GET: "bg-emerald-500/15 text-emerald-400 border-emerald-500/20",
    POST: "bg-blue-500/15 text-blue-400 border-blue-500/20",
    PATCH: "bg-amber-500/15 text-amber-400 border-amber-500/20",
    DELETE: "bg-red-500/15 text-red-400 border-red-500/20",
  };

  return (
    <div className="bg-surface-card/50 border border-border-subtle rounded-lg p-4">
      <div className="flex items-center gap-2 mb-2">
        <span className={`text-xs font-mono font-bold px-2 py-0.5 rounded border ${methodColors[method]}`}>
          {method}
        </span>
        <code className="text-sm font-mono text-text-primary">{path}</code>
      </div>
      <p className="text-sm text-text-secondary mb-2">{description}</p>
      {params && <p className="text-xs text-text-dim">{params}</p>}
      {body && (
        <pre className="bg-surface-strong/50 border border-border-subtle rounded p-2 mt-2 text-xs font-mono text-text-muted">{body}</pre>
      )}
    </div>
  );
}

function WorkflowExample({ title, steps }: { title: string; steps: string[] }) {
  return (
    <div className="bg-surface-card/50 border border-border-subtle rounded-lg p-4">
      <h3 className="font-medium text-text-primary mb-2">{title}</h3>
      <ol className="list-decimal list-inside space-y-1">
        {steps.map((step, i) => (
          <li key={i} className="text-sm text-text-secondary font-mono">{step}</li>
        ))}
      </ol>
    </div>
  );
}

function ErrorRow({ code, message }: { code: string; message: string }) {
  return (
    <div className="flex items-center gap-3">
      <code className="text-sm font-mono text-red-400 w-8">{code}</code>
      <span className="text-sm text-text-dim">{message}</span>
    </div>
  );
}
