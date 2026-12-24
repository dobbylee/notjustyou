import {
  DEFAULT_BASE_URL,
  disableReporting,
  enableReporting,
  getReportingSetupState,
  getReportingSurface,
  type ReportingSurfaceId,
} from "@notjustyou/cli/reporting-setup";
import { fetchInstalledSignalSummary, fetchStatusData } from "./api.js";
import type {
  CommunityServiceSummary,
  InstalledSignalServiceSummary,
  OfficialProviderAdvisory,
  OfficialServiceStatus,
  StatusData,
} from "./types.js";

export interface McpTool {
  name: string;
  title: string;
  description: string;
  inputSchema: JsonSchema;
  annotations: {
    readOnlyHint: boolean;
    destructiveHint: boolean;
    openWorldHint: boolean;
  };
}

export interface ToolResult {
  content: Array<{
    type: "text";
    text: string;
  }>;
  structuredContent?: object;
  isError?: boolean;
}

export class ToolExecutionError extends Error {}

type JsonSchema = {
  type: "object";
  properties: Record<string, unknown>;
  required?: string[];
  additionalProperties: false;
};

export const STATUS_TOOLS = [
  {
    name: "list_surfaces",
    title: "List Not Just You Surfaces",
    description:
      "List AI service surfaces with public community, installed-signal, and official status summaries.",
    inputSchema: {
      type: "object",
      properties: {
        provider: {
          type: "string",
          description: "Optional provider id such as openai, anthropic, google, or cursor for Grok Build (formerly Cursor).",
        },
      },
      additionalProperties: false,
    },
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      openWorldHint: false,
    },
  },
  {
    name: "get_surface_status",
    title: "Get Surface Status",
    description:
      "Get public Not Just You status for one service surface by serviceId.",
    inputSchema: {
      type: "object",
      properties: {
        serviceId: {
          type: "string",
          description: "Service id, for example openai-api.",
        },
      },
      required: ["serviceId"],
      additionalProperties: false,
    },
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      openWorldHint: false,
    },
  },
  {
    name: "get_recent_signals",
    title: "Get Recent Signals",
    description:
      "Get recent installed-client signal aggregates for one service surface.",
    inputSchema: {
      type: "object",
      properties: {
        serviceId: {
          type: "string",
          description: "Service id, for example openai-api.",
        },
        windowMinutes: {
          type: "integer",
          minimum: 1,
          maximum: 60,
          description: "Signal summary window in minutes. Defaults to the server default.",
        },
      },
      required: ["serviceId"],
      additionalProperties: false,
    },
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      openWorldHint: false,
    },
  },
  {
    name: "explain_privacy",
    title: "Explain Privacy Boundary",
    description: "Explain the public privacy boundary for Not Just You status tools.",
    inputSchema: {
      type: "object",
      properties: {},
      additionalProperties: false,
    },
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      openWorldHint: false,
    },
  },
] as const satisfies readonly McpTool[];

export type StatusToolName = (typeof STATUS_TOOLS)[number]["name"];

export const LOCAL_SETUP_TOOLS = [
  {
    name: "get_reporting_setup_state",
    title: "Get Reporting Setup State",
    description:
      "Read local Not Just You automatic reporting setup state for Claude Code, the Grok Build desktop app (formerly Cursor), or Antigravity without exposing collector tokens or local file paths.",
    inputSchema: {
      type: "object",
      properties: {
        surface: {
          type: "string",
          enum: [
            "claude-code",
            "cursor",
            "antigravity-cli",
            "antigravity",
            "antigravity-ide",
          ],
          description: "Reporting surface to inspect. `cursor` is the Grok Build desktop app, formerly Cursor.",
        },
      },
      required: ["surface"],
      additionalProperties: false,
    },
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      openWorldHint: false,
    },
  },
  {
    name: "enable_reporting",
    title: "Enable Local Reporting",
    description:
      "Enable opt-in local hook reporting for Claude Code, the Grok Build desktop app (formerly Cursor), or Antigravity after the user explicitly asks for or confirms setup. This writes local config, registers a collector token, and may start the localhost hook receiver. It does not submit a signal.",
    inputSchema: {
      type: "object",
      properties: {
        surface: {
          type: "string",
          enum: [
            "claude-code",
            "cursor",
            "antigravity-cli",
            "antigravity",
            "antigravity-ide",
          ],
          description: "Reporting surface to enable. `cursor` is the Grok Build desktop app, formerly Cursor.",
        },
        confirmed: {
          type: "boolean",
          const: true,
          description: "Must be true only after explicit user request or confirmation.",
        },
        startReceiver: {
          type: "boolean",
          description: "Start the local hook receiver. Defaults to true.",
        },
        baseUrl: {
          type: "string",
          description: "Optional Not Just You base URL. Defaults to production.",
        },
      },
      required: ["surface", "confirmed"],
      additionalProperties: false,
    },
    annotations: {
      readOnlyHint: false,
      destructiveHint: true,
      openWorldHint: false,
    },
  },
  {
    name: "disable_reporting",
    title: "Disable Local Reporting",
    description:
      "Disable opt-in local hook reporting for Claude Code, the Grok Build desktop app (formerly Cursor), or Antigravity after the user explicitly asks for or confirms disabling. This updates local config and may rotate the collector registration to keep any remaining enabled surfaces allowlisted. It does not delete public data.",
    inputSchema: {
      type: "object",
      properties: {
        surface: {
          type: "string",
          enum: [
            "claude-code",
            "cursor",
            "antigravity-cli",
            "antigravity",
            "antigravity-ide",
          ],
          description: "Reporting surface to disable. `cursor` is the Grok Build desktop app, formerly Cursor.",
        },
        confirmed: {
          type: "boolean",
          const: true,
          description: "Must be true only after explicit user request or confirmation.",
        },
      },
      required: ["surface", "confirmed"],
      additionalProperties: false,
    },
    annotations: {
      readOnlyHint: false,
      destructiveHint: true,
      openWorldHint: false,
    },
  },
] as const satisfies readonly McpTool[];

export const TOOLS = [...STATUS_TOOLS, ...LOCAL_SETUP_TOOLS] as const;

export function getBaseUrl() {
  return process.env.NOTJUSTYOU_BASE_URL ?? DEFAULT_BASE_URL;
}

export async function callTool(
  name: string,
  argumentsValue: unknown,
  baseUrl = getBaseUrl(),
): Promise<ToolResult> {
  if (name === "list_surfaces") {
    const args = readObject(argumentsValue);
    rejectUnknownFields(args, ["provider"]);
    const provider = readOptionalString(args.provider, "provider");
    const data = await readStatusData(baseUrl);
    const surfaces = listSurfaceSummaries(data, provider);

    return jsonToolResult({
      surfaces,
      providerAdvisories: getProviderAdvisories(data, provider),
      sources: sourceAvailability(data),
    });
  }

  if (name === "get_surface_status") {
    const args = readObject(argumentsValue);
    rejectUnknownFields(args, ["serviceId"]);
    const serviceId = readRequiredString(args.serviceId, "serviceId");
    const data = await readStatusData(baseUrl);
    const status = getSurfaceSummary(data, serviceId);

    return jsonToolResult({
      serviceId,
      found: Boolean(status.community || status.installedSignals || status.official),
      ...status,
      providerAdvisories: getProviderAdvisories(data, getProviderId(serviceId)),
      sources: sourceAvailability(data),
    });
  }

  if (name === "get_recent_signals") {
    const args = readObject(argumentsValue);
    rejectUnknownFields(args, ["serviceId", "windowMinutes"]);
    const serviceId = readRequiredString(args.serviceId, "serviceId");
    const windowMinutes = readOptionalWindowMinutes(args.windowMinutes);
    const summary = await readInstalledSignalSummary(baseUrl, {
      serviceId,
      windowMinutes,
    });
    const installedSignals = summary.services.find(
      (service) => service.serviceId === serviceId,
    );

    return jsonToolResult({
      serviceId,
      windowMinutes: summary.windowMinutes,
      installedSignalsAvailable: true,
      installedSignals: installedSignals ? formatInstalled(installedSignals) : null,
    });
  }

  if (name === "explain_privacy") {
    rejectUnknownFields(readObject(argumentsValue), []);

    return jsonToolResult({
      readOnlyStatusTools: true,
      setupToolsWriteLocalConfig: true,
      toolSubmitsSignals: false,
      hookReceiverCanSendAfterOptIn: true,
      requiresCollectorTokenForStatusLookup: false,
      readsPublicEndpoints: [
        "/api/summary",
        "/api/signals/summary",
        "/api/official",
      ],
      doesNotCollect: [
        "prompt text",
        "request or response bodies",
        "headers",
        "API keys",
        "cookies",
        "source files",
        "diffs",
        "clipboard content",
        "exact IP addresses",
        "account emails",
        "machine or user names",
      ],
    });
  }

  if (name === "get_reporting_setup_state") {
    const args = readObject(argumentsValue);
    rejectUnknownFields(args, ["surface"]);
    const surface = readReportingSurface(args.surface);

    try {
      return jsonToolResult(redactReportingSetupResult(getReportingSetupState(surface)));
    } catch {
      throw new ToolExecutionError("Failed to read local reporting setup state.");
    }
  }

  if (name === "enable_reporting") {
    const args = readObject(argumentsValue);
    rejectUnknownFields(args, ["surface", "confirmed", "startReceiver", "baseUrl"]);
    assertConfirmed(args.confirmed);
    const surface = readReportingSurface(args.surface);
    const startReceiver = readOptionalBoolean(args.startReceiver, "startReceiver");
    const setupBaseUrl = readOptionalString(args.baseUrl, "baseUrl");

    try {
      return jsonToolResult({
        ...redactReportingSetupResult(
          await enableReporting({
            surface,
            baseUrl: setupBaseUrl ?? baseUrl,
            startReceiver,
          }),
        ),
        tokenPrinted: false,
        signalSubmitted: false,
      });
    } catch (error) {
      throw new ToolExecutionError(formatLocalReportingError("enable", error));
    }
  }

  if (name === "disable_reporting") {
    const args = readObject(argumentsValue);
    rejectUnknownFields(args, ["surface", "confirmed"]);
    assertConfirmed(args.confirmed);
    const surface = readReportingSurface(args.surface);

    try {
      return jsonToolResult({
        ...redactReportingSetupResult(await disableReporting({ surface })),
        tokenPrinted: false,
        signalSubmitted: false,
      });
    } catch (error) {
      throw new ToolExecutionError(formatLocalReportingError("disable", error));
    }
  }

  throw new Error(`Unknown tool: ${name}`);
}

export function toolErrorResult(error: unknown): ToolResult {
  return {
    content: [
      {
        type: "text",
        text: error instanceof Error ? error.message : String(error),
      },
    ],
    isError: true,
  };
}

async function readStatusData(
  baseUrl: string,
  options: {
    serviceId?: string;
  } = {},
) {
  try {
    return await fetchStatusData(baseUrl, options);
  } catch (error) {
    throw new ToolExecutionError(
      `Failed to read Not Just You status: ${errorMessage(error)}`,
    );
  }
}

async function readInstalledSignalSummary(
  baseUrl: string,
  options: {
    serviceId: string;
    windowMinutes?: number;
  },
) {
  try {
    return await fetchInstalledSignalSummary(baseUrl, options);
  } catch (error) {
    throw new ToolExecutionError(
      `Failed to read installed signal summary: ${errorMessage(error)}`,
    );
  }
}

function listSurfaceSummaries(data: StatusData, provider?: string) {
  return getServiceIds(data)
    .filter((serviceId) => !provider || getProviderId(serviceId) === provider)
    .map((serviceId) => ({
      serviceId,
      providerId: getProviderId(serviceId),
      ...getSurfaceSummary(data, serviceId),
    }));
}

function getSurfaceSummary(data: StatusData, serviceId: string) {
  const community = data.community?.services.find(
    (service) => service.serviceId === serviceId,
  );
  const installedSignals = data.installedSignals?.services.find(
    (service) => service.serviceId === serviceId,
  );
  const official = data.official?.services.find(
    (service) => service.serviceId === serviceId,
  );

  return {
    community: community ? formatCommunity(community) : null,
    installedSignals: installedSignals ? formatInstalled(installedSignals) : null,
    official: official ? formatOfficial(official) : null,
  };
}

function getServiceIds(data: StatusData) {
  return [
    ...new Set([
      ...(data.community?.services.map((service) => service.serviceId) ?? []),
      ...(data.installedSignals?.services.map((service) => service.serviceId) ?? []),
      ...(data.official?.services.map((service) => service.serviceId) ?? []),
    ]),
  ];
}

function getProviderId(serviceId: string) {
  return serviceId.split("-")[0] ?? "unknown";
}

function formatCommunity(service: CommunityServiceSummary) {
  return {
    total: service.total,
    counts: service.counts,
    state: service.communityState,
  };
}

function formatInstalled(service: InstalledSignalServiceSummary) {
  return {
    total: service.total,
    uniqueInstallationsApprox: service.uniqueInstallationsApprox,
    countsBySource: numericRecord(service.countsBySource),
    countsBySymptom: numericRecord(service.countsBySymptom),
    lastSignal: service.lastSignal
      ? {
          symptom: service.lastSignal.symptom,
          source: service.lastSignal.source,
          observedAt: service.lastSignal.observedAt,
        }
      : null,
  };
}

function formatOfficial(service: OfficialServiceStatus) {
  return {
    overall: service.overall,
    source: service.source,
    updatedAt: service.updatedAt,
  };
}

function getProviderAdvisories(data: StatusData, providerId?: string) {
  return (data.official?.providerAdvisories ?? [])
    .filter((advisory) => !providerId || advisory.providerId === providerId)
    .map(formatProviderAdvisory);
}

function formatProviderAdvisory(advisory: OfficialProviderAdvisory) {
  return {
    providerId: advisory.providerId,
    id: advisory.id,
    name: advisory.name,
    status: advisory.status,
    impact: advisory.impact,
    updatedAt: advisory.updatedAt,
  };
}

function sourceAvailability(data: StatusData) {
  return {
    community: Boolean(data.community),
    installedSignals: Boolean(data.installedSignals),
    official: Boolean(data.official),
  };
}

function jsonToolResult(value: object): ToolResult {
  return {
    content: [
      {
        type: "text",
        text: JSON.stringify(value, null, 2),
      },
    ],
    structuredContent: value,
    isError: false,
  };
}

function redactReportingSetupResult<T extends {
  serviceId: string;
  serviceIds?: string[];
  localHookSignalOptIn?: boolean;
}>(value: T) {
  const { serviceIds, ...safeValue } = value;
  const otherEnabledSurfaceCount =
    value.localHookSignalOptIn === true && Array.isArray(serviceIds)
      ? serviceIds.filter((serviceId) => serviceId !== value.serviceId).length
      : 0;

  return {
    ...safeValue,
    otherEnabledSurfaceCount,
  };
}

function readObject(value: unknown) {
  if (value === undefined || value === null) return {};

  if (typeof value !== "object" || Array.isArray(value)) {
    throw new Error("Tool arguments must be an object.");
  }

  return value as Record<string, unknown>;
}

function rejectUnknownFields(
  value: Record<string, unknown>,
  allowedFields: readonly string[],
) {
  const unknownField = Object.keys(value).find(
    (key) => !allowedFields.includes(key),
  );

  if (unknownField) {
    throw new Error(`Unknown argument: ${unknownField}`);
  }
}

function readRequiredString(value: unknown, name: string) {
  if (typeof value !== "string" || value.length === 0) {
    throw new Error(`${name} must be a non-empty string.`);
  }

  return value;
}

function readReportingSurface(value: unknown): ReportingSurfaceId {
  const surface = readRequiredString(value, "surface");
  getReportingSurface(surface);

  return surface as ReportingSurfaceId;
}

function readOptionalString(value: unknown, name: string) {
  if (value === undefined) return undefined;

  if (typeof value !== "string" || value.length === 0) {
    throw new Error(`${name} must be a non-empty string when provided.`);
  }

  return value;
}

function readOptionalBoolean(value: unknown, name: string) {
  if (value === undefined) return undefined;

  if (typeof value !== "boolean") {
    throw new Error(`${name} must be a boolean.`);
  }

  return value;
}

function assertConfirmed(value: unknown) {
  if (value !== true) {
    throw new Error("confirmed must be true after explicit user request or confirmation.");
  }
}

function readOptionalWindowMinutes(value: unknown) {
  if (value === undefined) return undefined;

  if (!Number.isInteger(value) || Number(value) < 1 || Number(value) > 60) {
    throw new Error("windowMinutes must be an integer from 1 to 60 when provided.");
  }

  return Number(value);
}

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : String(error);
}

function formatLocalReportingError(action: "enable" | "disable", error: unknown) {
  const actionText = action === "enable" ? "enable" : "disable";
  if (error instanceof Error && isSafeLocalReportingError(error.message)) {
    return `Failed to ${actionText} local reporting: ${error.message}`;
  }

  return `Failed to ${actionText} local reporting.`;
}

function isSafeLocalReportingError(message: string) {
  return (
    message.startsWith("Existing config uses a different collector source.") ||
    message.startsWith("Existing cli_hook config includes unsupported local hook service ") ||
    message.startsWith("--enable-local-hooks ") ||
    message.startsWith("Unsupported source: ") ||
    message.startsWith("Unsupported service: ")
  );
}

function numericRecord(value: Record<string, number>) {
  return Object.fromEntries(
    Object.entries(value).filter((entry): entry is [string, number] => {
      const [, count] = entry;

      return typeof count === "number";
    }),
  );
}
