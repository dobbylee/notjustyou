import { callTool, toolErrorResult, ToolExecutionError, TOOLS } from "./tools.js";

const LEGACY_PROTOCOL_VERSION = "2025-06-18";
const MODERN_PROTOCOL_VERSION = "2026-07-28";
const META_PREFIX = "io.modelcontextprotocol/";
const UNSUPPORTED_PROTOCOL_VERSION = -32022;

const SERVER_INFO = {
  name: "notjustyou-mcp",
  title: "Not Just You MCP",
  version: "0.2.8",
};
const CAPABILITIES = { tools: { listChanged: false } };
const INSTRUCTIONS =
  "Not Just You status lookup and explicit local reporting setup. This server does not submit signals directly.";
// Tools are fixed for the life of the installed package.
const CACHE_HINTS = { ttlMs: 300_000, cacheScope: "public" };

type JsonRpcId = string | number | null;

interface JsonRpcRequest {
  jsonrpc: "2.0";
  id?: JsonRpcId;
  method?: string;
  params?: unknown;
}

export async function handleJsonRpcMessage(message: unknown) {
  if (!isJsonRpcRequest(message) || !message.method) {
    return errorResponse(null, -32600, "Invalid Request");
  }

  if (message.id === undefined) {
    return null;
  }

  try {
    const meta = readRequestMeta(message.params);
    if (message.method === "server/discover" || `${META_PREFIX}protocolVersion` in meta) {
      return await handleModernRequest(message.id, message.method, message.params, meta);
    }

    if (message.method === "initialize") {
      return successResponse(message.id, {
        protocolVersion: LEGACY_PROTOCOL_VERSION,
        capabilities: CAPABILITIES,
        serverInfo: SERVER_INFO,
        instructions: INSTRUCTIONS,
      });
    }

    if (message.method === "ping") {
      return successResponse(message.id, {});
    }

    if (message.method === "tools/list") {
      return successResponse(message.id, { tools: TOOLS });
    }

    if (message.method === "tools/call") {
      return successResponse(message.id, await handleToolCall(message.params));
    }

    return methodNotFound(message.id, message.method);
  } catch (error) {
    return errorResponse(
      message.id,
      -32602,
      error instanceof Error ? error.message : String(error),
    );
  }
}

// Protocol 2026-07-28 has no handshake: every request names its own version.
async function handleModernRequest(
  id: JsonRpcId,
  method: string,
  params: unknown,
  meta: Record<string, unknown>,
) {
  const version = meta[`${META_PREFIX}protocolVersion`];
  if (typeof version !== "string") {
    throw new Error(`_meta must include ${META_PREFIX}protocolVersion.`);
  }
  if (version !== MODERN_PROTOCOL_VERSION) {
    return errorResponse(id, UNSUPPORTED_PROTOCOL_VERSION, "Unsupported protocol version", {
      supported: [MODERN_PROTOCOL_VERSION],
      requested: version,
    });
  }
  if (!isObject(meta[`${META_PREFIX}clientCapabilities`])) {
    throw new Error(`_meta must include ${META_PREFIX}clientCapabilities.`);
  }

  if (method === "server/discover") {
    return modernResponse(id, {
      supportedVersions: [MODERN_PROTOCOL_VERSION],
      capabilities: CAPABILITIES,
      instructions: INSTRUCTIONS,
      ...CACHE_HINTS,
    });
  }

  if (method === "tools/list") {
    return modernResponse(id, { tools: TOOLS, ...CACHE_HINTS });
  }

  if (method === "tools/call") {
    const name = readToolName(readParamsObject(params).name);
    if (!TOOLS.some((tool) => tool.name === name)) {
      throw new Error(`Unknown tool: ${name}`);
    }
    // This revision reports bad arguments as tool errors so a model can retry.
    return modernResponse(id, await handleToolCall(params).catch(toolErrorResult));
  }

  return methodNotFound(id, method);
}

async function handleToolCall(value: unknown) {
  const params = readParamsObject(value);
  const name = readToolName(params.name);

  return callTool(name, params.arguments).catch((error: unknown) => {
    if (error instanceof ToolExecutionError) return toolErrorResult(error);
    throw error;
  });
}

export function parseJsonRpcLine(line: string) {
  return JSON.parse(line) as unknown;
}

export function serializeJsonRpcMessage(message: unknown) {
  return `${JSON.stringify(message)}\n`;
}

function successResponse(id: JsonRpcId, result: unknown) {
  return {
    jsonrpc: "2.0",
    id,
    result,
  };
}

function modernResponse(id: JsonRpcId, result: object) {
  return successResponse(id, {
    ...result,
    resultType: "complete",
    _meta: { [`${META_PREFIX}serverInfo`]: SERVER_INFO },
  });
}

function methodNotFound(id: JsonRpcId, method: string) {
  return errorResponse(id, -32601, `Method not found: ${method}`);
}

function errorResponse(id: JsonRpcId, code: number, message: string, data?: unknown) {
  return {
    jsonrpc: "2.0",
    id,
    error: {
      code,
      message,
      ...(data === undefined ? {} : { data }),
    },
  };
}

function isJsonRpcRequest(value: unknown): value is JsonRpcRequest {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }

  const candidate = value as Record<string, unknown>;

  return candidate.jsonrpc === "2.0";
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readRequestMeta(params: unknown) {
  return isObject(params) && isObject(params._meta) ? params._meta : {};
}

function readParamsObject(value: unknown) {
  if (!isObject(value)) {
    throw new Error("params must be an object.");
  }

  return value;
}

function readToolName(value: unknown) {
  if (typeof value !== "string" || value.length === 0) {
    throw new Error("Tool name must be a non-empty string.");
  }

  return value;
}
