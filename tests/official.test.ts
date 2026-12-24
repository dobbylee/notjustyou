import { describe, expect, it } from "vitest";
import { getGoogleProductStatus, type GoogleStatusIncident } from "@/lib/official/google";
import {
  findStatuspageComponent,
  findStatuspageComponents,
  getStatuspageProviderAdvisories,
  getWorstStatuspageComponent,
} from "@/lib/official/statuspage";
import type { OfficialOverallStatus, OfficialProviderStatus } from "@/lib/official/types";

describe("official status helpers", () => {
  it("keeps matching a component by id after the provider renames it", () => {
    const status = providerStatus("cursor", [
      ["vsny1qv7v86c", "Grok Build: Terminal UI"],
    ]);

    expect(
      findStatuspageComponent(status, {
        componentId: "vsny1qv7v86c",
        componentName: "CLI",
      })?.name,
    ).toBe("Grok Build: Terminal UI");
  });

  it("prefers the component id over another component with the same name", () => {
    const status = providerStatus("openai", [
      ["api-login", "Login"],
      ["chatgpt-login", "Login"],
    ]);

    expect(
      findStatuspageComponent(status, {
        componentId: "chatgpt-login",
        componentName: "Login",
      })?.id,
    ).toBe("chatgpt-login");
  });

  it("falls back to the component name when the id is unknown", () => {
    const status = providerStatus("cursor", [["reissued-id", "IDE"]]);

    expect(
      findStatuspageComponent(status, {
        componentId: "rflc60xp5jp2",
        componentName: "ide",
      })?.id,
    ).toBe("reissued-id");
    expect(
      findStatuspageComponent(status, {
        componentId: "missing-id",
        componentName: "Missing",
      }),
    ).toBeUndefined();
  });

  it("reports the worst status across the components of one surface", () => {
    const status = providerStatus("openai", [
      ["chat", "Chat Completions"],
      ["responses", "Responses", "degraded"],
    ]);
    const chat = { componentId: "chat", componentName: "Chat Completions" };
    const responses = { componentId: "responses", componentName: "Responses" };
    const components = findStatuspageComponents(status, [chat, responses]);

    expect(components).toHaveLength(2);
    expect(getWorstStatuspageComponent(components ?? [])?.name).toBe("Responses");
    expect(
      findStatuspageComponents(status, [
        chat,
        { componentId: "missing", componentName: "Missing" },
      ]),
    ).toBeUndefined();
  });

  it("preserves active provider advisories without assigning them to a component", () => {
    expect(
      getStatuspageProviderAdvisories(
        "openai",
        {
          incidents: [
            {
              id: "provider-advisory",
              name: "Enterprise access advisory",
              status: "identified",
              impact: "none",
              updated_at: "2026-07-18T00:01:00.000Z",
              components: [],
            },
            {
              id: "component-incident",
              name: "Responses errors",
              status: "investigating",
              impact: "minor",
              components: [{ id: "openai-responses" }],
            },
            {
              id: "resolved-provider-advisory",
              name: "Resolved advisory",
              status: "resolved",
              impact: "none",
              components: [],
            },
          ],
        },
        "2026-07-18T00:00:00.000Z",
      ),
    ).toEqual([
      {
        providerId: "openai",
        id: "provider-advisory",
        name: "Enterprise access advisory",
        status: "identified",
        impact: "none",
        updatedAt: "2026-07-18T00:01:00.000Z",
      },
    ]);
  });

  it("maps active Google service disruptions to degraded", () => {
    const incidents: GoogleStatusIncident[] = [
      {
        id: "incident-1",
        created: "2026-05-09T00:00:00+00:00",
        affected_products: [{ id: "gemini", title: "Gemini" }],
        most_recent_update: {
          when: "2026-05-09T00:30:00+00:00",
          status: "SERVICE_DISRUPTION",
        },
      },
    ];

    expect(
      getGoogleProductStatus(
        "gemini",
        incidents,
        new Date("2026-05-09T01:00:00.000Z"),
      ),
    ).toEqual({
      overall: "degraded",
      updatedAt: "2026-05-09T00:30:00+00:00",
    });
  });

  it("ignores resolved Google incidents", () => {
    const incidents: GoogleStatusIncident[] = [
      {
        id: "incident-1",
        created: "2026-05-08T00:00:00+00:00",
        end: "2026-05-08T01:00:00+00:00",
        affected_products: [{ id: "gemini", title: "Gemini" }],
        most_recent_update: {
          when: "2026-05-08T01:00:00+00:00",
          status: "AVAILABLE",
        },
      },
    ];

    expect(
      getGoogleProductStatus(
        "gemini",
        incidents,
        new Date("2026-05-09T01:00:00.000Z"),
      ).overall,
    ).toBe("operational");
  });
});

function providerStatus(
  providerId: OfficialProviderStatus["providerId"],
  components: Array<[id: string, name: string, status?: OfficialOverallStatus]>,
): OfficialProviderStatus {
  const updatedAt = "2026-12-24T00:00:00.000Z";

  return {
    providerId,
    overall: "operational",
    source: "official",
    updatedAt,
    components: components.map(([id, name, status = "operational"]) => ({
      id,
      name,
      status,
      updatedAt,
    })),
  };
}
