import { describe, expect, it } from "vitest";
import { CATALOG as catalogDefinition, PROVIDERS, type ServiceSurface } from "@/lib/catalog";

const CATALOG: readonly ServiceSurface[] = catalogDefinition;

describe("catalog", () => {
  it("has unique service ids", () => {
    const ids = CATALOG.map((service) => service.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("only references known providers", () => {
    const providerIds = new Set(PROVIDERS.map((provider) => provider.id));

    expect(CATALOG.every((service) => providerIds.has(service.providerId))).toBe(true);
  });

  it("keeps official status refs on the owning provider", () => {
    expect(
      CATALOG.every(
        (service) =>
          !service.officialStatusRef ||
          service.officialStatusRef.providerId === service.providerId,
      ),
    ).toBe(true);
  });

  it("maps each official status component to one surface", () => {
    const componentIds = CATALOG.flatMap(({ officialStatusRef: ref }) => {
      if (ref?.kind === "statuspage_component") return [ref.componentId];
      if (ref?.kind === "statuspage_components") {
        return ref.components.map((component) => component.componentId);
      }
      return [];
    });

    expect(componentIds.every((id) => id.length > 0)).toBe(true);
    expect(new Set(componentIds).size).toBe(componentIds.length);
  });

  it("uses the fixed report options for every service", () => {
    expect(
      CATALOG.every((service) =>
        service.reportOptions.join(",") === "slow,error,down",
      ),
    ).toBe(true);
  });

  it("maps OpenAI surfaces to official status components", () => {
    const officialRefByServiceId = new Map(
      CATALOG.filter((service) => service.providerId === "openai").map((service) => [
        service.id,
        service.officialStatusRef,
      ]),
    );

    expect(officialRefByServiceId.get("openai-codex-cli")).toMatchObject({
      kind: "statuspage_component",
      componentName: "CLI",
    });
    expect(officialRefByServiceId.get("openai-codex-app")).toMatchObject({
      kind: "statuspage_component",
      componentName: "Codex in ChatGPT Desktop",
    });
    expect(officialRefByServiceId.get("openai-codex-web")).toMatchObject({
      kind: "statuspage_component",
      componentId: "01JVCV8YSWZFRSM1G5CVP253SK",
      componentName: "Codex on Web",
    });
    expect(officialRefByServiceId.get("openai-codex-vscode")).toMatchObject({
      kind: "statuspage_component",
      componentName: "VS Code extension",
    });
    expect(officialRefByServiceId.get("openai-codex-api")).toMatchObject({
      kind: "statuspage_component",
      componentName: "Codex API",
    });
    expect(officialRefByServiceId.get("openai-chatgpt")).toMatchObject({
      kind: "statuspage_component",
      componentName: "Conversations",
    });
    expect(officialRefByServiceId.get("openai-chatgpt-work")).toMatchObject({
      kind: "statuspage_component",
      componentName: "ChatGPT Work",
    });
    expect(officialRefByServiceId.get("openai-api")).toMatchObject({
      kind: "statuspage_components",
      components: [
        { componentName: "Chat Completions" },
        { componentName: "Responses" },
      ],
    });
    expect(officialRefByServiceId.has("openai-codex-desktop")).toBe(false);
    expect(officialRefByServiceId.has("openai-chatgpt-web")).toBe(false);
    expect(officialRefByServiceId.has("openai-chatgpt-desktop")).toBe(false);
  });

  it("orders the primary OpenAI dashboard surfaces by user workflow", () => {
    const primarySurfaceIds = new Set([
      "openai-chatgpt",
      "openai-chatgpt-work",
      "openai-codex-api",
      "openai-api",
    ]);

    expect(
      CATALOG.filter((service) => primarySurfaceIds.has(service.id)).map(
        (service) => service.id,
      ),
    ).toEqual([
      "openai-chatgpt",
      "openai-chatgpt-work",
      "openai-codex-api",
      "openai-api",
    ]);
  });

  it("keeps supporting OpenAI and Cursor surfaces out of dashboard defaults", () => {
    expect(
      CATALOG.filter(
        (service) =>
          service.providerId === "openai" &&
          service.dashboardVisibility !== "hidden",
      ).map((service) => service.name),
    ).toEqual([
      "Codex CLI",
      "Codex (ChatGPT Desktop)",
      "ChatGPT",
      "ChatGPT Work",
      "OpenAI API",
    ]);

    expect(
      CATALOG.filter(
        (service) =>
          service.providerId === "cursor" &&
          service.dashboardVisibility !== "hidden",
      ).map((service) => service.name),
    ).toEqual([
      "Grok Build IDE",
      "Grok Build TUI",
      "Grok Build Cloud Agents",
      "Grok Bot",
    ]);
  });

  it("keeps the Google service catalog organized by current surfaces", () => {
    expect(
      CATALOG.filter((service) => service.providerId === "google").map((service) => ({
        id: service.id,
        name: service.name,
        surfaceType: service.surfaceType,
      })),
    ).toEqual([
      {
        id: "google-antigravity-cli",
        name: "Antigravity CLI",
        surfaceType: "cli",
      },
      {
        id: "google-antigravity",
        name: "Antigravity App",
        surfaceType: "app",
      },
      {
        id: "google-antigravity-ide",
        name: "Antigravity IDE",
        surfaceType: "ide",
      },
      {
        id: "google-gemini-web",
        name: "Gemini Web",
        surfaceType: "web",
      },
      {
        id: "google-gemini-api",
        name: "Gemini Developer API",
        surfaceType: "api",
      },
      {
        id: "google-vertex-gemini-api",
        name: "Gemini on Agent Platform",
        surfaceType: "api",
      },
    ]);

    expect(
      CATALOG.find((service) => service.id === "google-gemini-api")
        ?.officialStatusRef,
    ).toBeUndefined();
    expect(
      CATALOG.find((service) => service.id === "google-vertex-gemini-api")
        ?.officialStatusRef,
    ).toMatchObject({
      kind: "google_cloud_product",
      productName: "Gemini on Agent Platform",
    });
  });

  it("maps current Cursor agent surfaces to official status components", () => {
    expect(
      CATALOG.filter((service) => service.providerId === "cursor").map(
        (service) => ({
          id: service.id,
          name: service.name,
          surfaceType: service.surfaceType,
          componentName:
            service.officialStatusRef?.kind === "statuspage_component"
              ? service.officialStatusRef.componentName
              : null,
        }),
      ),
    ).toEqual([
      {
        id: "cursor-ide",
        name: "Grok Build IDE",
        surfaceType: "ide",
        componentName: "IDE",
      },
      {
        id: "cursor-cli",
        name: "Grok Build TUI",
        surfaceType: "cli",
        componentName: "Grok Build: Terminal UI",
      },
      {
        id: "cursor-cloud-agents",
        name: "Grok Build Cloud Agents",
        surfaceType: "code",
        componentName: "Grok Build: Cloud Agents",
      },
      {
        id: "cursor-review-agents",
        name: "Grok Build Review Agents",
        surfaceType: "code",
        componentName: "Grok Build: Review Agents",
      },
      {
        id: "cursor-automations",
        name: "Grok Build Automations",
        surfaceType: "code",
        componentName: "Grok Build: Automations",
      },
      {
        id: "cursor-origin",
        name: "Grok Origin",
        surfaceType: "collaboration",
        componentName: "Origin",
      },
      {
        id: "cursor-grok-bot",
        name: "Grok Bot",
        surfaceType: "collaboration",
        componentName: "Grok Bot",
      },
    ]);
  });
});
