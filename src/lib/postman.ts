export function generatePostmanCollection() {
  const baseUrl = "{{baseUrl}}";

  return {
    info: {
      name: "Vellum API",
      description: "Selected Vellum API examples, not a complete route inventory. Tasks and Agent requests use Bearer API tokens; token-management requests require a session cookie. Run Authentication > Log In and let Postman save the cookie before using the Tokens folder.",
      schema: "https://schema.getpostman.com/json/collection/v2.1.0/collection.json",
    },
    auth: {
      type: "bearer",
      bearer: [
        { key: "token", value: "{{apiToken}}", type: "string" },
      ],
    },
    variable: [
      { key: "baseUrl", value: "http://localhost:3000/api" },
      { key: "apiToken", value: "vellum_your_token_here" },
      { key: "email", value: "" },
      { key: "password", value: "" },
      { key: "projectId", value: "" },
      { key: "taskId", value: "" },
      { key: "tokenId", value: "" },
    ],
    item: [
      {
        name: "Authentication",
        description: "Run Log In to create a session cookie for the cookie-only Tokens endpoints.",
        auth: { type: "noauth" },
        item: [
          {
            name: "Log In (session cookie)",
            request: {
              method: "POST",
              auth: { type: "noauth" },
              url: { raw: `${baseUrl}/auth/login` },
              header: [{ key: "Content-Type", value: "application/json" }],
              body: {
                mode: "raw",
                raw: JSON.stringify({ email: "{{email}}", password: "{{password}}" }, null, 2),
              },
            },
          },
        ],
      },
      {
        name: "Tasks",
        item: [
          {
            name: "List Tasks",
            request: {
              method: "GET",
              url: { raw: `${baseUrl}/tasks?projectId={{projectId}}` },
            },
          },
          {
            name: "Create Task",
            request: {
              method: "POST",
              url: { raw: `${baseUrl}/tasks` },
              header: [{ key: "Content-Type", value: "application/json" }],
              body: {
                mode: "raw",
                raw: JSON.stringify({ title: "New task", projectId: "{{projectId}}", priority: "medium" }, null, 2),
              },
            },
          },
          {
            name: "Update Task",
            request: {
              method: "PATCH",
              url: { raw: `${baseUrl}/tasks/{{taskId}}` },
              header: [{ key: "Content-Type", value: "application/json" }],
              body: {
                mode: "raw",
                raw: JSON.stringify({ status: "in_progress" }, null, 2),
              },
            },
          },
          {
            name: "Delete Task",
            request: {
              method: "DELETE",
              url: { raw: `${baseUrl}/tasks/{{taskId}}` },
            },
          },
        ],
      },
      {
        name: "Agent",
        item: [
          {
            name: "List Tasks",
            request: {
              method: "GET",
              url: { raw: `${baseUrl}/agent/tasks` },
            },
          },
          {
            name: "Claim Task",
            request: {
              method: "POST",
              url: { raw: `${baseUrl}/agent/tasks/{{taskId}}/claim` },
            },
          },
          {
            name: "Update Status",
            request: {
              method: "POST",
              url: { raw: `${baseUrl}/agent/tasks/{{taskId}}/status` },
              header: [{ key: "Content-Type", value: "application/json" }],
              body: {
                mode: "raw",
                raw: JSON.stringify({ status: "review" }, null, 2),
              },
            },
          },
          {
            name: "Add Comment",
            request: {
              method: "POST",
              url: { raw: `${baseUrl}/agent/tasks/{{taskId}}/comment` },
              header: [{ key: "Content-Type", value: "application/json" }],
              body: {
                mode: "raw",
                raw: JSON.stringify({ content: "Progress update: working on this" }, null, 2),
              },
            },
          },
          {
            name: "List Projects",
            request: {
              method: "GET",
              url: { raw: `${baseUrl}/agent/projects` },
            },
          },
        ],
      },
      {
        name: "Tokens",
        description: "Session-cookie endpoints. Run Authentication > Log In first; the Postman cookie jar must retain tf_session for this host.",
        auth: { type: "noauth" },
        item: [
          {
            name: "List Tokens",
            request: {
              method: "GET",
              url: { raw: `${baseUrl}/tokens` },
            },
          },
          {
            name: "Create Token",
            request: {
              method: "POST",
              url: { raw: `${baseUrl}/tokens` },
              header: [{ key: "Content-Type", value: "application/json" }],
              body: {
                mode: "raw",
                raw: JSON.stringify({ name: "My Integration", expiresInDays: 90 }, null, 2),
              },
            },
          },
          {
            name: "Revoke Token",
            request: {
              method: "DELETE",
              url: { raw: `${baseUrl}/tokens/{{tokenId}}` },
            },
          },
        ],
      },
    ],
  };
}
