export type ProviderId = "anthropic" | "openai" | "google" | "cursor";

export type SurfaceType =
  | "web"
  | "desktop"
  | "app"
  | "api"
  | "cli"
  | "code"
  | "ide"
  | "collaboration";

export type ReportStatus = "slow" | "error" | "down";

export type DashboardVisibility = "hidden";

export type StatuspageProviderId = Extract<
  ProviderId,
  "anthropic" | "openai" | "cursor"
>;

// Providers rename components but keep their ids. The name is a fallback for a
// status page that reissues ids.
export interface StatuspageComponentRef {
  componentId: string;
  componentName: string;
}

export type OfficialStatusRef =
  | ({
      providerId: StatuspageProviderId;
      kind: "statuspage_component";
    } & StatuspageComponentRef)
  | {
      providerId: StatuspageProviderId;
      kind: "statuspage_components";
      components: readonly StatuspageComponentRef[];
    }
  | {
      providerId: "google";
      kind: "google_workspace_product" | "google_cloud_product";
      productId: string;
      productName: string;
    };

export interface Provider {
  id: ProviderId;
  name: string;
}

export interface ServiceSurface {
  id: string;
  providerId: ProviderId;
  name: string;
  surfaceType: SurfaceType;
  officialStatusRef?: OfficialStatusRef;
  dashboardVisibility?: DashboardVisibility;
  reportOptions: readonly ReportStatus[];
}

export const REPORT_STATUSES = ["slow", "error", "down"] as const satisfies
  readonly ReportStatus[];

export const PROVIDERS = [
  {
    id: "anthropic",
    name: "Anthropic",
  },
  {
    id: "openai",
    name: "OpenAI",
  },
  {
    id: "google",
    name: "Google",
  },
  {
    id: "cursor",
    name: "Grok Build",
  },
] as const satisfies readonly Provider[];

export const CATALOG = [
  {
    id: "anthropic-claude-code",
    providerId: "anthropic",
    name: "Claude Code",
    surfaceType: "code",
    officialStatusRef: {
      providerId: "anthropic",
      kind: "statuspage_component",
      componentId: "yyzkbfz2thpt",
      componentName: "Claude Code",
    },
    reportOptions: REPORT_STATUSES,
  },
  {
    id: "anthropic-claude-ai",
    providerId: "anthropic",
    name: "Claude.ai",
    surfaceType: "web",
    officialStatusRef: {
      providerId: "anthropic",
      kind: "statuspage_component",
      componentId: "rwppv331jlwc",
      componentName: "claude.ai",
    },
    reportOptions: REPORT_STATUSES,
  },
  {
    id: "anthropic-claude-cowork",
    providerId: "anthropic",
    name: "Claude Cowork",
    surfaceType: "collaboration",
    officialStatusRef: {
      providerId: "anthropic",
      kind: "statuspage_component",
      componentId: "bpp5gb3hpjcl",
      componentName: "Claude Cowork",
    },
    reportOptions: REPORT_STATUSES,
  },
  {
    id: "anthropic-claude-api",
    providerId: "anthropic",
    name: "Claude API",
    surfaceType: "api",
    officialStatusRef: {
      providerId: "anthropic",
      kind: "statuspage_component",
      componentId: "k8w3r06qmzrp",
      componentName: "Claude API (api.anthropic.com)",
    },
    reportOptions: REPORT_STATUSES,
  },
  {
    id: "openai-codex-cli",
    providerId: "openai",
    name: "Codex CLI",
    surfaceType: "cli",
    officialStatusRef: {
      providerId: "openai",
      kind: "statuspage_component",
      componentId: "01KMKFAMWKNQ84Z1766MV08ZDE",
      componentName: "CLI",
    },
    reportOptions: REPORT_STATUSES,
  },
  {
    id: "openai-codex-app",
    providerId: "openai",
    name: "Codex (ChatGPT Desktop)",
    surfaceType: "app",
    officialStatusRef: {
      providerId: "openai",
      kind: "statuspage_component",
      componentId: "01KMKFAMWKQ81YWSE1Z18R6VHR",
      componentName: "Codex in ChatGPT Desktop",
    },
    reportOptions: REPORT_STATUSES,
  },
  {
    id: "openai-codex-web",
    providerId: "openai",
    name: "Codex Web",
    surfaceType: "web",
    officialStatusRef: {
      providerId: "openai",
      kind: "statuspage_component",
      componentId: "01JVCV8YSWZFRSM1G5CVP253SK",
      componentName: "Codex on Web",
    },
    dashboardVisibility: "hidden",
    reportOptions: REPORT_STATUSES,
  },
  {
    id: "openai-codex-vscode",
    providerId: "openai",
    name: "Codex VS Code extension",
    surfaceType: "ide",
    officialStatusRef: {
      providerId: "openai",
      kind: "statuspage_component",
      componentId: "01KMP3KP5M8X0EBTVW6KN327EE",
      componentName: "VS Code extension",
    },
    dashboardVisibility: "hidden",
    reportOptions: REPORT_STATUSES,
  },
  {
    id: "openai-chatgpt",
    providerId: "openai",
    name: "ChatGPT",
    surfaceType: "app",
    officialStatusRef: {
      providerId: "openai",
      kind: "statuspage_component",
      componentId: "01JMXBNJXGV1T5GT2M9XA83XNG",
      componentName: "Conversations",
    },
    reportOptions: REPORT_STATUSES,
  },
  {
    id: "openai-chatgpt-work",
    providerId: "openai",
    name: "ChatGPT Work",
    surfaceType: "collaboration",
    officialStatusRef: {
      providerId: "openai",
      kind: "statuspage_component",
      componentId: "01KX45G1SH21AX5DT93D4HMF0P",
      componentName: "ChatGPT Work",
    },
    reportOptions: REPORT_STATUSES,
  },
  {
    id: "openai-codex-api",
    providerId: "openai",
    name: "Codex API",
    surfaceType: "api",
    officialStatusRef: {
      providerId: "openai",
      kind: "statuspage_component",
      componentId: "01KMP3KP5MGE23B80K1EK4S8PV",
      componentName: "Codex API",
    },
    dashboardVisibility: "hidden",
    reportOptions: REPORT_STATUSES,
  },
  {
    id: "openai-api",
    providerId: "openai",
    name: "OpenAI API",
    surfaceType: "api",
    officialStatusRef: {
      providerId: "openai",
      kind: "statuspage_components",
      components: [
        { componentId: "01JMXBRMFE6N2NNT7DG6XZQ6PW", componentName: "Chat Completions" },
        { componentId: "01JP8CD9JR3HR6Y7G4Q75N4DVW", componentName: "Responses" },
      ],
    },
    reportOptions: REPORT_STATUSES,
  },
  {
    id: "google-antigravity-cli",
    providerId: "google",
    name: "Antigravity CLI",
    surfaceType: "cli",
    reportOptions: REPORT_STATUSES,
  },
  {
    id: "google-antigravity",
    providerId: "google",
    name: "Antigravity App",
    surfaceType: "app",
    reportOptions: REPORT_STATUSES,
  },
  {
    id: "google-antigravity-ide",
    providerId: "google",
    name: "Antigravity IDE",
    surfaceType: "ide",
    reportOptions: REPORT_STATUSES,
  },
  {
    id: "google-gemini-web",
    providerId: "google",
    name: "Gemini Web",
    surfaceType: "web",
    officialStatusRef: {
      providerId: "google",
      kind: "google_workspace_product",
      productId: "npdyhgECDJ6tB66MxXyo",
      productName: "Gemini",
    },
    reportOptions: REPORT_STATUSES,
  },
  {
    id: "google-gemini-api",
    providerId: "google",
    name: "Gemini Developer API",
    surfaceType: "api",
    reportOptions: REPORT_STATUSES,
  },
  {
    id: "google-vertex-gemini-api",
    providerId: "google",
    name: "Gemini on Agent Platform",
    surfaceType: "api",
    officialStatusRef: {
      providerId: "google",
      kind: "google_cloud_product",
      productId: "Z0FZJAMvEB4j3NbCJs6B",
      productName: "Gemini on Agent Platform",
    },
    reportOptions: REPORT_STATUSES,
  },
  {
    id: "cursor-ide",
    providerId: "cursor",
    name: "Grok Build IDE",
    surfaceType: "ide",
    officialStatusRef: {
      providerId: "cursor",
      kind: "statuspage_component",
      componentId: "rflc60xp5jp2",
      componentName: "IDE",
    },
    reportOptions: REPORT_STATUSES,
  },
  {
    id: "cursor-cli",
    providerId: "cursor",
    name: "Grok Build TUI",
    surfaceType: "cli",
    officialStatusRef: {
      providerId: "cursor",
      kind: "statuspage_component",
      componentId: "vsny1qv7v86c",
      componentName: "Grok Build: Terminal UI",
    },
    reportOptions: REPORT_STATUSES,
  },
  {
    id: "cursor-cloud-agents",
    providerId: "cursor",
    name: "Grok Build Cloud Agents",
    surfaceType: "code",
    officialStatusRef: {
      providerId: "cursor",
      kind: "statuspage_component",
      componentId: "mwv1g9sc7kdh",
      componentName: "Grok Build: Cloud Agents",
    },
    reportOptions: REPORT_STATUSES,
  },
  {
    id: "cursor-review-agents",
    providerId: "cursor",
    name: "Grok Build Review Agents",
    surfaceType: "code",
    officialStatusRef: {
      providerId: "cursor",
      kind: "statuspage_component",
      componentId: "2x2chyqwmkzl",
      componentName: "Grok Build: Review Agents",
    },
    dashboardVisibility: "hidden",
    reportOptions: REPORT_STATUSES,
  },
  {
    id: "cursor-automations",
    providerId: "cursor",
    name: "Grok Build Automations",
    surfaceType: "code",
    officialStatusRef: {
      providerId: "cursor",
      kind: "statuspage_component",
      componentId: "k0trcq273dr6",
      componentName: "Grok Build: Automations",
    },
    dashboardVisibility: "hidden",
    reportOptions: REPORT_STATUSES,
  },
  {
    id: "cursor-origin",
    providerId: "cursor",
    name: "Grok Origin",
    surfaceType: "collaboration",
    officialStatusRef: {
      providerId: "cursor",
      kind: "statuspage_component",
      componentId: "xwjpvdf81qh9",
      componentName: "Origin",
    },
    dashboardVisibility: "hidden",
    reportOptions: REPORT_STATUSES,
  },
  {
    id: "cursor-grok-bot",
    providerId: "cursor",
    name: "Grok Bot",
    surfaceType: "collaboration",
    officialStatusRef: {
      providerId: "cursor",
      kind: "statuspage_component",
      componentId: "sm5wkcnqkvr9",
      componentName: "Grok Bot",
    },
    reportOptions: REPORT_STATUSES,
  },
] as const satisfies readonly ServiceSurface[];

export function getProvider(providerId: ProviderId) {
  return PROVIDERS.find((provider) => provider.id === providerId);
}

export function getService(serviceId: string) {
  return CATALOG.find((service) => service.id === serviceId);
}

export function isReportStatus(value: unknown): value is ReportStatus {
  return (
    typeof value === "string" &&
    REPORT_STATUSES.includes(value as ReportStatus)
  );
}
