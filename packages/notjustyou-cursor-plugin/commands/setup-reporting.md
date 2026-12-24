---
name: setup-reporting
description: Enable or disable Not Just You metadata-only Grok Build desktop app (formerly Cursor) failure reporting through the bundled MCP setup tools.
---

# Set Up Not Just You Reporting

Use this command when the user asks to enable, configure, set up, disable, or turn off Not Just You reporting for the Grok Build desktop app (formerly Cursor).

First explain:

- Reporting is optional and off until the user opts in.
- It sends anonymous metadata-only Grok Build `stop` and `sessionEnd` error signals through the local Not Just You receiver.
- Grok Build hook events are reduced to an allowlisted local envelope only after `cursor-ide` hook reporting opt-in exists.
- It does not send prompts, commands, outputs, tool input or result bodies, file paths, file contents, headers, API keys, cookies, account emails, machine names, or local usernames.
- It is best-effort installed-client reporting, not guaranteed outage detection.

Never read, print, quote, summarize, or display the local Not Just You config
file. Never reveal `collectorToken`, collector token values, `collectorId`, or
raw config JSON in any response.

Ask for explicit confirmation before enabling or disabling reporting.

If the user confirms enablement, call:

the bundled Not Just You MCP tool `enable_reporting` with `surface: "cursor"` and
`confirmed: true`.

If the user confirms disabling reporting, call:

the bundled Not Just You MCP tool `disable_reporting` with `surface: "cursor"` and
`confirmed: true`.

If the setup MCP tools are unavailable, show the fallback commands:

```bash
npx -y @notjustyou/cli@0.3.7 enable cursor --quiet
npx -y @notjustyou/cli@0.3.7 disable cursor --quiet
```

Do not run shell commands from this command file.
