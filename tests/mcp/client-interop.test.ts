import {
  Client,
  StreamableHTTPClientTransport,
  type JSONRPCMessage,
  type Transport,
} from "@modelcontextprotocol/client";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DELETE, GET, POST } from "@/app/mcp/route";
import { resetRemoteMcpRateLimitForTests } from "@/lib/mcp/rate-limit";
import { handleJsonRpcMessage } from "@/packages/notjustyou-mcp/src/protocol";

const MODERN = "2026-07-28";

afterEach(() => {
  vi.unstubAllGlobals();
  resetRemoteMcpRateLimitForTests();
});

describe.each([
  { server: "remote", createTransport: createRemoteTransport, toolCount: 4 },
  { server: "installed", createTransport: createInstalledTransport, toolCount: 7 },
])("$server MCP server with the official client", ({ createTransport, toolCount }) => {
  it.each([
    { client: "current-only", mode: { pin: MODERN }, modern: true },
    { client: "current with fallback", mode: "auto", modern: true },
    { client: "initialize-based", mode: "legacy", modern: false },
  ] as const)("serves a $client client", async ({ mode, modern }) => {
    const statusFetch = vi.fn();
    vi.stubGlobal("fetch", statusFetch);
    const client = new Client(
      { name: "interop-test", version: "1.0.0" },
      { versionNegotiation: { mode } },
    );

    await client.connect(createTransport());
    try {
      expect(client.getDiscoverResult()?.supportedVersions).toEqual(
        modern ? [MODERN] : undefined,
      );
      expect(client.getServerCapabilities()).toEqual({ tools: { listChanged: false } });
      expect(client.getInstructions()).toMatch(/status/i);
      expect((await client.listTools()).tools).toHaveLength(toolCount);

      const result = await client.callTool({ name: "explain_privacy", arguments: {} });
      expect(result.isError ?? false).toBe(false);
      expect(result.structuredContent).toBeDefined();
    } finally {
      await client.close();
    }
    expect(statusFetch).not.toHaveBeenCalled();
  });
});

function createRemoteTransport(): Transport {
  return new StreamableHTTPClientTransport(new URL("http://localhost/mcp"), {
    fetch: async (input, init) => {
      const request = new Request(input, init);
      if (request.method === "GET") return GET();
      if (request.method === "DELETE") return DELETE();
      return POST(request);
    },
  });
}

function createInstalledTransport(): Transport {
  const transport: Transport = {
    start: async () => {},
    close: async () => transport.onclose?.(),
    send: async (message) => {
      const response = await handleJsonRpcMessage(JSON.parse(JSON.stringify(message)));
      if (response) transport.onmessage?.(response as JSONRPCMessage);
    },
  };
  return transport;
}
