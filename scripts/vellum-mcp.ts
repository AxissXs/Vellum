import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { createVellumApiClient } from "../src/mcp/api-client";
import { createVellumMcpServer } from "../src/mcp/server";

async function main() {
  const baseUrl = process.env.VELLUM_BASE_URL;
  const apiToken = process.env.VELLUM_API_TOKEN;

  if (!baseUrl) throw new Error("VELLUM_BASE_URL is required.");
  if (!apiToken) throw new Error("VELLUM_API_TOKEN is required.");

  const api = createVellumApiClient({ baseUrl, apiToken });
  const server = createVellumMcpServer(api);
  await server.connect(new StdioServerTransport());
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : "Unknown startup error.";
  process.stderr.write(`Vellum MCP server failed to start: ${message}\n`);
  process.exitCode = 1;
});
