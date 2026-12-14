import assert from "node:assert/strict";
import test from "node:test";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { createVellumApiClient, type VellumApiClientOptions } from "./api-client";
import { createVellumMcpServer } from "./server";

const BASE_URL = "https://vellum.example";
const API_TOKEN = "vellum_0123456789abcdef";
const PROJECT_ID = "00000000-0000-4000-8000-000000000001";
const TASK_ID = "00000000-0000-4000-8000-000000000002";

interface CapturedRequest {
  url: URL;
  init: RequestInit;
}

function fakeFetch(
  handler: (request: CapturedRequest) => Promise<Response>
): { fetchImpl: typeof fetch; requests: CapturedRequest[] } {
  const requests: CapturedRequest[] = [];
  const fetchImpl: typeof fetch = async (input, init = {}) => {
    const url = input instanceof Request ? new URL(input.url) : new URL(input.toString());
    const request = { url, init };
    requests.push(request);
    return handler(request);
  };
  return { fetchImpl, requests };
}

async function withClient<T>(
  options: Omit<VellumApiClientOptions, "fetchImpl"> & { fetchImpl: typeof fetch },
  run: (client: Client) => Promise<T>
): Promise<T> {
  const api = createVellumApiClient(options);
  const server = createVellumMcpServer(api);
  const client = new Client({ name: "vellum-mcp-test-client", version: "1.0.0" });
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();

  await Promise.all([
    server.connect(serverTransport),
    client.connect(clientTransport),
  ]);

  try {
    return await run(client);
  } finally {
    await client.close();
  }
}

function readTextBlock(result: unknown): string {
  assert.ok(typeof result === "object" && result !== null && "content" in result);
  const content = (result as { content?: unknown }).content;
  assert.ok(Array.isArray(content), "expected MCP content blocks");
  const textBlock = content.find((item: unknown) =>
    typeof item === "object" && item !== null && "type" in item && item.type === "text"
  ) as { text?: unknown } | undefined;
  assert.ok(typeof textBlock?.text === "string", "expected an MCP text result");
  return textBlock.text;
}

function readTextResult(result: unknown): unknown {
  return JSON.parse(readTextBlock(result));
}

test("registers only the reviewed tools; no ID-based get tools", async () => {
  const { fetchImpl } = fakeFetch(async () => Response.json({ projects: [] }));

  await withClient({ baseUrl: BASE_URL, apiToken: API_TOKEN, fetchImpl }, async (client) => {
    const response = await client.listTools();
    assert.deepEqual(
      response.tools.map((tool) => tool.name).sort(),
      [
        "add_task_comment",
        "create_task",
        "list_projects",
        "list_tasks",
        "search_projects",
        "search_tasks",
        "update_task",
      ].sort()
    );
    assert.equal(response.tools.some((tool) => tool.name === "get_task" || tool.name === "get_project"), false);
  });
});

test("list_tasks sends Bearer auth and filters, then returns only the task fields it promises", async () => {
  const { fetchImpl, requests } = fakeFetch(async () => Response.json({
    tasks: [{
      id: TASK_ID,
      title: "Prepare release",
      description: null,
      status: "todo",
      priority: "high",
      projectId: PROJECT_ID,
      assigneeId: null,
      creatorId: "00000000-0000-4000-8000-000000000003",
      dueDate: null,
      position: "0",
      createdAt: "2026-12-14T12:00:00.000Z",
      updatedAt: "2026-12-14T12:00:00.000Z",
      deletedAt: "internal-field-must-not-be-forwarded",
    }],
  }));

  await withClient({ baseUrl: BASE_URL, apiToken: API_TOKEN, fetchImpl }, async (client) => {
    const result = await client.callTool({
      name: "list_tasks",
      arguments: { projectId: PROJECT_ID, status: "todo" },
    });

    assert.equal(result.isError, undefined);
    assert.deepEqual(readTextResult(result), [{
      id: TASK_ID,
      title: "Prepare release",
      description: null,
      status: "todo",
      priority: "high",
      projectId: PROJECT_ID,
      assigneeId: null,
      creatorId: "00000000-0000-4000-8000-000000000003",
      dueDate: null,
      position: "0",
      createdAt: "2026-12-14T12:00:00.000Z",
      updatedAt: "2026-12-14T12:00:00.000Z",
    }]);
  });

  assert.equal(requests.length, 1);
  assert.equal(requests[0].url.origin, BASE_URL);
  assert.equal(requests[0].url.pathname, "/api/agent/tasks");
  assert.equal(requests[0].url.searchParams.get("projectId"), PROJECT_ID);
  assert.equal(requests[0].url.searchParams.get("status"), "todo");
  assert.equal(requests[0].url.searchParams.get("assigneeId"), null);
  assert.equal(new Headers(requests[0].init.headers).get("authorization"), `Bearer ${API_TOKEN}`);
  assert.equal(new Headers(requests[0].init.headers).get("cookie"), null);
});

test("list_projects returns only the documented project summary", async () => {
  const { fetchImpl, requests } = fakeFetch(async () => Response.json({
    projects: [{
      id: PROJECT_ID,
      name: "Operations",
      description: null,
      status: "active",
      taskCount: 4,
      ownerId: "internal-field-must-not-be-forwarded",
    }],
  }));

  await withClient({ baseUrl: BASE_URL, apiToken: API_TOKEN, fetchImpl }, async (client) => {
    const result = await client.callTool({ name: "list_projects" });
    assert.deepEqual(readTextResult(result), [{
      id: PROJECT_ID,
      name: "Operations",
      description: null,
      status: "active",
      taskCount: 4,
    }]);
  });

  assert.equal(requests.length, 1);
  assert.equal(requests[0].url.pathname, "/api/agent/projects");
});

test("search tools map MCP query/limit fields to the existing API contract", async () => {
  const { fetchImpl, requests } = fakeFetch(async (request) => {
    if (request.url.pathname.endsWith("/tasks/search")) return Response.json({ tasks: [] });
    return Response.json({ projects: [{
      id: PROJECT_ID,
      name: "Platform",
      description: "Core app",
      status: "active",
      archived: true,
      ownerId: "private-field-must-not-be-forwarded",
    }] });
  });

  await withClient({ baseUrl: BASE_URL, apiToken: API_TOKEN, fetchImpl }, async (client) => {
    await client.callTool({ name: "search_tasks", arguments: { query: "release", limit: 7 } });
    const projectResult = await client.callTool({
      name: "search_projects",
      arguments: { query: "platform", limit: 5 },
    });
    assert.deepEqual(readTextResult(projectResult), [{
      id: PROJECT_ID,
      name: "Platform",
      description: "Core app",
      status: "active",
      archived: true,
    }]);
  });

  assert.equal(requests.length, 2);
  assert.equal(requests[0].url.pathname, "/api/agent/tasks/search");
  assert.equal(requests[0].url.searchParams.get("q"), "release");
  assert.equal(requests[0].url.searchParams.get("limit"), "7");
  assert.equal(requests[1].url.pathname, "/api/agent/projects/search");
  assert.equal(requests[1].url.searchParams.get("q"), "platform");
  assert.equal(requests[1].url.searchParams.get("limit"), "5");
});

test("create, update, and comment tools call only the checked agent routes", async () => {
  const { fetchImpl, requests } = fakeFetch(async (request) => {
    if (request.url.pathname === "/api/agent/tasks" && request.init.method === "POST") {
      return Response.json({ task: {
        id: TASK_ID,
        title: "Draft release notes",
        description: null,
        status: "todo",
        priority: "medium",
        projectId: PROJECT_ID,
        assigneeId: null,
        creatorId: "00000000-0000-4000-8000-000000000003",
        dueDate: null,
        deletedAt: null,
      } }, { status: 201 });
    }
    if (request.url.pathname === `/api/agent/tasks/${TASK_ID}` && request.init.method === "PATCH") {
      return Response.json({ task: {
        id: TASK_ID,
        title: "Final release notes",
        description: null,
        status: "review",
        priority: "high",
        projectId: PROJECT_ID,
        assigneeId: null,
        creatorId: "00000000-0000-4000-8000-000000000003",
      } });
    }
    if (request.url.pathname === `/api/agent/tasks/${TASK_ID}/comment`) {
      return Response.json({ comment: {
        id: "00000000-0000-4000-8000-000000000004",
        taskId: TASK_ID,
        content: "Ready for review.",
        authorId: "00000000-0000-4000-8000-000000000003",
        parentId: "internal-field-must-not-be-forwarded",
      } }, { status: 201 });
    }
    throw new Error("Unexpected test route");
  });

  await withClient({ baseUrl: BASE_URL, apiToken: API_TOKEN, fetchImpl }, async (client) => {
    const created = await client.callTool({
      name: "create_task",
      arguments: { title: "Draft release notes", projectId: PROJECT_ID },
    });
    assert.equal((readTextResult(created) as { title: string }).title, "Draft release notes");

    const updated = await client.callTool({
      name: "update_task",
      arguments: { taskId: TASK_ID, title: "Final release notes", status: "review" },
    });
    assert.equal((readTextResult(updated) as { status: string }).status, "review");

    const comment = await client.callTool({
      name: "add_task_comment",
      arguments: { taskId: TASK_ID, content: "Ready for review." },
    });
    assert.deepEqual(readTextResult(comment), {
      id: "00000000-0000-4000-8000-000000000004",
      taskId: TASK_ID,
      content: "Ready for review.",
      authorId: "00000000-0000-4000-8000-000000000003",
    });
  });

  assert.deepEqual(requests.map((request) => `${request.init.method} ${request.url.pathname}`), [
    "POST /api/agent/tasks",
    `PATCH /api/agent/tasks/${TASK_ID}`,
    `POST /api/agent/tasks/${TASK_ID}/comment`,
  ]);
  assert.deepEqual(JSON.parse(String(requests[0].init.body)), {
    title: "Draft release notes",
    projectId: PROJECT_ID,
  });
  assert.deepEqual(JSON.parse(String(requests[1].init.body)), {
    title: "Final release notes",
    status: "review",
  });
});

test("input schema rejects undersized search terms before making an API request", async () => {
  const { fetchImpl, requests } = fakeFetch(async () => Response.json({ tasks: [] }));

  await withClient({ baseUrl: BASE_URL, apiToken: API_TOKEN, fetchImpl }, async (client) => {
    let errorText = "";
    try {
      const result = await client.callTool({ name: "search_tasks", arguments: { query: "x" } });
      errorText = readTextBlock(result);
      assert.equal(result.isError, true);
    } catch (error) {
      errorText = error instanceof Error ? error.message : String(error);
    }
    assert.match(errorText, /query|input|argument/i);

    const emptyPatch = await client.callTool({
      name: "update_task",
      arguments: { taskId: TASK_ID },
    });
    assert.equal(emptyPatch.isError, true);
    assert.match(readTextBlock(emptyPatch), /at least one field to update/i);
  });

  assert.equal(requests.length, 0);
});

test("API errors are mapped safely without forwarding response bodies or the token", async () => {
  const { fetchImpl } = fakeFetch(async () => new Response(
    JSON.stringify({ error: `private server detail ${API_TOKEN}` }),
    { status: 401, headers: { "content-type": "application/json" } }
  ));

  await withClient({ baseUrl: BASE_URL, apiToken: API_TOKEN, fetchImpl }, async (client) => {
    const result = await client.callTool({ name: "list_projects" });
    assert.equal(result.isError, true);
    const text = readTextBlock(result);
    assert.match(text, /rejected the API token/);
    assert.doesNotMatch(text, /private server detail|vellum_0123456789abcdef/);
  });
});

test("rejects insecure remote URLs and malformed API tokens", () => {
  const inertFetch: typeof fetch = async () => Response.json({});
  assert.throws(
    () => createVellumApiClient({ baseUrl: "http://vellum.example", apiToken: API_TOKEN, fetchImpl: inertFetch }),
    /must use HTTPS/
  );
  assert.throws(
    () => createVellumApiClient({ baseUrl: "https://vellum.example/api", apiToken: API_TOKEN, fetchImpl: inertFetch }),
    /without an \/api path/
  );
  assert.throws(
    () => createVellumApiClient({ baseUrl: BASE_URL, apiToken: "not-a-token", fetchImpl: inertFetch }),
    /VELLUM_API_TOKEN/
  );

  assert.doesNotThrow(() => createVellumApiClient({
    baseUrl: "http://localhost:3000",
    apiToken: API_TOKEN,
    fetchImpl: inertFetch,
  }));
});
