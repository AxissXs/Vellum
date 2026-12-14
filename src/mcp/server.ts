import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import type { VellumApiClient } from "./api-client";
import { VellumApiError } from "./api-client";

const taskStatusSchema = z.enum(["backlog", "todo", "in_progress", "review", "done"]);
const taskPrioritySchema = z.enum(["low", "medium", "high", "urgent"]);
const uuidSchema = z.string().uuid();
const isoDateSchema = z.union([
  z.iso.date(),
  z.iso.datetime({ offset: true }),
]).describe("Expected an ISO 8601 date or datetime.");

const taskResponseSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string().nullable().optional(),
  status: taskStatusSchema,
  priority: taskPrioritySchema,
  projectId: z.string(),
  assigneeId: z.string().nullable().optional(),
  creatorId: z.string().nullable().optional(),
  dueDate: z.union([z.string(), z.null()]).optional(),
  position: z.string().optional(),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
  assigneeName: z.string().nullable().optional(),
  assigneeAvatar: z.string().nullable().optional(),
  projectName: z.string().optional(),
}).passthrough();

const projectResponseSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().nullable().optional(),
  status: z.string().optional(),
  taskCount: z.number().optional(),
  visibility: z.string().optional(),
  archived: z.boolean().optional(),
}).passthrough();

const commentResponseSchema = z.object({
  id: z.string(),
  content: z.string(),
  taskId: z.string(),
  authorId: z.string(),
  createdAt: z.string().optional(),
}).passthrough();

const listTasksInput = {
  projectId: uuidSchema.optional().describe("Limit results to this project UUID."),
  status: taskStatusSchema.optional().describe("Optional task status filter."),
  assigneeId: uuidSchema.optional().describe("Optional assignee user UUID filter."),
};

const searchTasksInput = {
  query: z.string().trim().min(2).max(200).describe("Text to find in task titles and descriptions (2–200 characters)."),
  projectId: uuidSchema.optional().describe("Optional project UUID filter."),
  status: taskStatusSchema.optional().describe("Optional task status filter."),
  limit: z.number().int().min(1).max(50).optional().describe("Maximum results (1–50; defaults to 20)."),
};

const createTaskInput = {
  title: z.string().trim().min(1).max(500).describe("Task title."),
  projectId: uuidSchema.describe("Project UUID. Vellum checks whether the token owner can access it."),
  description: z.string().max(20_000).optional().describe("Optional task description."),
  priority: taskPrioritySchema.optional().describe("Priority; defaults to medium."),
  status: taskStatusSchema.optional().describe("Initial status; defaults to todo."),
  assigneeId: uuidSchema.optional().describe("Optional assignee user UUID."),
  dueDate: isoDateSchema.optional().describe("Optional due date in ISO 8601 format."),
};

const updateTaskInput = {
  taskId: uuidSchema.describe("Task UUID."),
  title: z.string().trim().min(1).max(500).optional(),
  description: z.string().max(20_000).nullable().optional().describe("Set to null to clear the description."),
  status: taskStatusSchema.optional(),
  priority: taskPrioritySchema.optional(),
  assigneeId: uuidSchema.nullable().optional().describe("Set to null to unassign the task."),
  dueDate: isoDateSchema.nullable().optional().describe("Set to null to clear the due date."),
  position: z.string().max(100).optional().describe("Optional Kanban position value."),
};

const addTaskCommentInput = {
  taskId: uuidSchema.describe("Task UUID."),
  content: z.string().trim().min(1).max(10_000).describe("Comment text (1–10,000 characters)."),
};

const searchProjectsInput = {
  query: z.string().trim().min(2).max(200).describe("Text to find in project names and descriptions (2–200 characters)."),
  limit: z.number().int().min(1).max(50).optional().describe("Maximum results (1–50; defaults to 20)."),
};

export function createVellumMcpServer(api: VellumApiClient): McpServer {
  const server = new McpServer({ name: "vellum", version: "1.0.0" });

  server.registerTool(
    "list_tasks",
    {
      title: "List Vellum tasks",
      description: "List tasks using Vellum's existing project-visibility filters. The underlying endpoint does not paginate; use search_tasks for narrower results.",
      inputSchema: listTasksInput,
      annotations: { readOnlyHint: true, openWorldHint: true },
    },
    async ({ projectId, status, assigneeId }) => runTool(async () => {
      const payload = await api.get<unknown>("/api/agent/tasks", { projectId, status, assigneeId });
      return expectArray(payload, "tasks", taskResponseSchema).map(toTaskOutput);
    })
  );

  server.registerTool(
    "search_tasks",
    {
      title: "Search Vellum tasks",
      description: "Search task titles and descriptions through Vellum's visibility-filtered search endpoint.",
      inputSchema: searchTasksInput,
      annotations: { readOnlyHint: true, openWorldHint: true },
    },
    async ({ query, projectId, status, limit }) => runTool(async () => {
      const payload = await api.get<unknown>("/api/agent/tasks/search", {
        q: query,
        projectId,
        status,
        limit,
      });
      return expectArray(payload, "tasks", taskResponseSchema).map(toTaskOutput);
    })
  );

  server.registerTool(
    "create_task",
    {
      title: "Create a Vellum task",
      description: "Create a task in an accessible Vellum project. This makes a persistent change and is attributed to the API token's user.",
      inputSchema: createTaskInput,
      annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: true },
    },
    async (input) => runTool(async () => {
      const payload = await api.post<unknown>("/api/agent/tasks", {
        title: input.title,
        projectId: input.projectId,
        description: input.description,
        priority: input.priority,
        status: input.status,
        assigneeId: input.assigneeId,
        dueDate: input.dueDate,
      });
      return toTaskOutput(expectEntity(payload, "task", taskResponseSchema));
    })
  );

  server.registerTool(
    "update_task",
    {
      title: "Update a Vellum task",
      description: "Update fields on a live task. Vellum checks access to its parent project. This makes a persistent change and is attributed to the API token's user.",
      inputSchema: updateTaskInput,
      annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: true },
    },
    async ({ taskId, ...changes }) => runTool(async () => {
      const patch = removeUndefined(changes);
      if (Object.keys(patch).length === 0) {
        throw new ToolInputError("Provide at least one field to update.");
      }
      const payload = await api.patch<unknown>(`/api/agent/tasks/${encodeURIComponent(taskId)}`, patch);
      return toTaskOutput(expectEntity(payload, "task", taskResponseSchema));
    })
  );

  server.registerTool(
    "add_task_comment",
    {
      title: "Add a Vellum task comment",
      description: "Add a comment to a live task whose parent project is accessible to the token's user. This makes a persistent change and is attributed to the API token's user.",
      inputSchema: addTaskCommentInput,
      annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: true },
    },
    async ({ taskId, content }) => runTool(async () => {
      const payload = await api.post<unknown>(
        `/api/agent/tasks/${encodeURIComponent(taskId)}/comment`,
        { content }
      );
      return toCommentOutput(expectEntity(payload, "comment", commentResponseSchema));
    })
  );

  server.registerTool(
    "list_projects",
    {
      title: "List Vellum projects",
      description: "List non-archived projects using Vellum's existing project-visibility filter.",
      annotations: { readOnlyHint: true, openWorldHint: true },
    },
    async () => runTool(async () => {
      const payload = await api.get<unknown>("/api/agent/projects");
      return expectArray(payload, "projects", projectResponseSchema).map(toProjectOutput);
    })
  );

  server.registerTool(
    "search_projects",
    {
      title: "Search Vellum projects",
      description: "Search project names and descriptions through Vellum's visibility-filtered search endpoint. The endpoint can include archived projects.",
      inputSchema: searchProjectsInput,
      annotations: { readOnlyHint: true, openWorldHint: true },
    },
    async ({ query, limit }) => runTool(async () => {
      const payload = await api.get<unknown>("/api/agent/projects/search", { q: query, limit });
      return expectArray(payload, "projects", projectResponseSchema).map(toProjectOutput);
    })
  );

  return server;
}

function expectArray<T>(payload: unknown, key: string, schema: z.ZodType<T>): T[] {
  if (typeof payload !== "object" || payload === null || !(key in payload)) {
    throw new Error("Vellum returned an unexpected response.");
  }
  const candidate = (payload as Record<string, unknown>)[key];
  const parsed = z.array(schema).safeParse(candidate);
  if (!parsed.success) throw new Error("Vellum returned an unexpected response.");
  return parsed.data;
}

function expectEntity<T>(payload: unknown, key: string, schema: z.ZodType<T>): T {
  if (typeof payload !== "object" || payload === null || !(key in payload)) {
    throw new Error("Vellum returned an unexpected response.");
  }
  const parsed = schema.safeParse((payload as Record<string, unknown>)[key]);
  if (!parsed.success) throw new Error("Vellum returned an unexpected response.");
  return parsed.data;
}

function toTaskOutput(task: z.infer<typeof taskResponseSchema>) {
  return {
    id: task.id,
    title: task.title,
    description: task.description ?? null,
    status: task.status,
    priority: task.priority,
    projectId: task.projectId,
    ...(task.assigneeId !== undefined ? { assigneeId: task.assigneeId } : {}),
    ...(task.creatorId !== undefined ? { creatorId: task.creatorId } : {}),
    ...(task.dueDate !== undefined ? { dueDate: task.dueDate } : {}),
    ...(task.position !== undefined ? { position: task.position } : {}),
    ...(task.createdAt !== undefined ? { createdAt: task.createdAt } : {}),
    ...(task.updatedAt !== undefined ? { updatedAt: task.updatedAt } : {}),
    ...(task.assigneeName !== undefined ? { assigneeName: task.assigneeName } : {}),
    ...(task.assigneeAvatar !== undefined ? { assigneeAvatar: task.assigneeAvatar } : {}),
    ...(task.projectName !== undefined ? { projectName: task.projectName } : {}),
  };
}

function toProjectOutput(project: z.infer<typeof projectResponseSchema>) {
  return {
    id: project.id,
    name: project.name,
    description: project.description ?? null,
    ...(project.status !== undefined ? { status: project.status } : {}),
    ...(project.taskCount !== undefined ? { taskCount: project.taskCount } : {}),
    ...(project.visibility !== undefined ? { visibility: project.visibility } : {}),
    ...(project.archived !== undefined ? { archived: project.archived } : {}),
  };
}

function toCommentOutput(comment: z.infer<typeof commentResponseSchema>) {
  return {
    id: comment.id,
    taskId: comment.taskId,
    content: comment.content,
    authorId: comment.authorId,
    ...(comment.createdAt !== undefined ? { createdAt: comment.createdAt } : {}),
  };
}

function removeUndefined<T extends Record<string, unknown>>(value: T): Partial<T> {
  return Object.fromEntries(Object.entries(value).filter(([, field]) => field !== undefined)) as Partial<T>;
}

class ToolInputError extends Error {}

async function runTool<T>(operation: () => Promise<T>) {
  try {
    const value = await operation();
    return { content: [{ type: "text" as const, text: JSON.stringify(value, null, 2) ?? "null" }] };
  } catch (error) {
    const message = error instanceof VellumApiError || error instanceof ToolInputError
      ? error.message
      : error instanceof Error && error.message === "Vellum returned an unexpected response."
        ? error.message
        : "The Vellum MCP server could not complete this request.";
    return { isError: true, content: [{ type: "text" as const, text: message }] };
  }
}
