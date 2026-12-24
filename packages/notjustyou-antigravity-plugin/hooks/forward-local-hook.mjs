#!/usr/bin/env node

import { existsSync, readFileSync, realpathSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const ANTIGRAVITY_SERVICE_IDS = new Set([
  "google-antigravity-cli",
  "google-antigravity",
  "google-antigravity-ide",
]);
const RECEIVER_URL =
  process.env.NOTJUSTYOU_HOOK_RECEIVER_URL ?? "http://127.0.0.1:8765/hook";
// Hook input carries the last user prompt, so it can be long. The prompt is read
// only to parse the JSON and never leaves this process.
const MAX_STDIN_BYTES = 1024 * 1024;
const RECEIVER_HEALTH = {
  ok: true,
  name: "notjustyou-hook-receiver",
};

async function main() {
  const hookEventName = process.argv[2] ?? "Stop";
  const config = readAntigravityReportingConfig();
  if (!config) return writeHookResponse(hookEventName);
  const { serviceId, localReceiverToken } = config;

  const input = await readStdinJson();
  const event = toRawAntigravityHookEnvelope(input, hookEventName, serviceId);
  if (!event) return writeHookResponse(hookEventName);

  if (!isLocalReceiverUrl(RECEIVER_URL)) return writeHookResponse(hookEventName);
  if (!(await isNotJustYouReceiver(RECEIVER_URL, localReceiverToken))) {
    return writeHookResponse(hookEventName);
  }

  try {
    await fetch(RECEIVER_URL, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-notjustyou-receiver-token": localReceiverToken,
      },
      body: JSON.stringify(event),
      signal: AbortSignal.timeout(1000),
    });
  } catch {
    // Local collection is best-effort and must not block Antigravity.
  }

  writeHookResponse(hookEventName);
}

export function getConfiguredAntigravityServiceId(env = process.env) {
  return readAntigravityReportingConfig(env)?.serviceId ?? null;
}

function readAntigravityReportingConfig(env = process.env) {
  const configPath = getConfigPath(env);
  if (!existsSync(configPath)) return null;

  try {
    const config = JSON.parse(readFileSync(configPath, "utf8"));
    const configuredServices = Array.isArray(config?.serviceIds)
      ? config.serviceIds.filter((serviceId) => ANTIGRAVITY_SERVICE_IDS.has(serviceId))
      : [];

    if (configuredServices.length !== 1) return null;

    return config?.source === "cli_hook" &&
      config?.localHookSignalOptIn === true &&
      typeof config.localReceiverToken === "string"
      ? { serviceId: configuredServices[0], localReceiverToken: config.localReceiverToken }
      : null;
  } catch {
    return null;
  }
}

function getConfigPath(env) {
  if (env.NOTJUSTYOU_CONFIG_PATH) return env.NOTJUSTYOU_CONFIG_PATH;

  const configHome =
    env.XDG_CONFIG_HOME && env.XDG_CONFIG_HOME.trim()
      ? env.XDG_CONFIG_HOME
      : join(homedir(), ".config");

  return join(configHome, "notjustyou", "config.json");
}

export function toRawAntigravityHookEnvelope(input, hookEventName, serviceId) {
  if (!ANTIGRAVITY_SERVICE_IDS.has(serviceId)) return null;
  if (!input || typeof input !== "object" || Array.isArray(input)) return null;

  const eventName = normalizeEventName(hookEventName);
  if (eventName !== "stop") return null;

  if (input.fullyIdle !== true) return null;

  // Antigravity sends upper-case reasons such as ERROR and USER_CANCELED. Only an
  // error counts, even when another reason comes with error text.
  const reason =
    typeof input.terminationReason === "string"
      ? input.terminationReason.toLowerCase()
      : "";
  const hasError = typeof input.error === "string" && input.error.length > 0;
  if (reason ? reason !== "error" : !hasError) return null;
  const terminationReason = reason === "error" ? "error" : undefined;

  return {
    rawHook: "antigravity",
    payload: {
      hook_event_name: "Stop",
      service_id: serviceId,
      termination_reason: terminationReason,
      has_error: hasError,
      fully_idle: true,
      client_version: normalizeOptionalVersion(
        process.env.NOTJUSTYOU_ANTIGRAVITY_VERSION,
      ),
    },
  };
}

async function readStdinJson() {
  let body = "";
  for await (const chunk of process.stdin) {
    body += String(chunk);
    if (Buffer.byteLength(body, "utf8") > MAX_STDIN_BYTES) return null;
  }

  try {
    return JSON.parse(body);
  } catch {
    return null;
  }
}

export function isLocalReceiverUrl(value) {
  try {
    const url = new URL(value);
    return (
      url.protocol === "http:" &&
      url.pathname === "/hook" &&
      (url.hostname === "127.0.0.1" ||
        url.hostname === "localhost" ||
        url.hostname === "[::1]")
    );
  } catch {
    return false;
  }
}

async function isNotJustYouReceiver(value, receiverToken) {
  try {
    const healthUrl = new URL("/health", value);
    const response = await fetch(healthUrl, {
      method: "GET",
      headers: {
        "x-notjustyou-receiver-token": receiverToken,
      },
      signal: AbortSignal.timeout(500),
    });
    const body = await response.json();
    return (
      response.ok &&
      body?.ok === RECEIVER_HEALTH.ok &&
      body?.name === RECEIVER_HEALTH.name &&
      body?.mode === "send"
    );
  } catch {
    return false;
  }
}

function writeHookResponse(hookEventName) {
  if (normalizeEventName(hookEventName) === "stop") {
    process.stdout.write(`${JSON.stringify({ decision: "" })}\n`);
    return;
  }

  process.stdout.write("{}\n");
}

function normalizeEventName(value) {
  return typeof value === "string" ? value.toLowerCase() : "";
}

function normalizeOptionalVersion(value) {
  if (typeof value !== "string") return undefined;
  if (value.length < 1 || value.length > 80) return undefined;
  return /^[0-9]+(?:\.[0-9]+){0,3}(?:[-+][0-9A-Za-z.-]+)?$/.test(value)
    ? value
    : undefined;
}

function isDirectRun(metaUrl, argvPath = process.argv[1]) {
  if (!argvPath) return false;

  try {
    return realpathSync(argvPath) === realpathSync(fileURLToPath(metaUrl));
  } catch {
    return false;
  }
}

if (isDirectRun(import.meta.url)) {
  void main();
}
