# Not Just You Plugin For Grok Build (Formerly Cursor)

Plugin for the Cursor desktop app, which was renamed to the Grok Build desktop
app on November 30, 2026. The app still reads plugins from `~/.cursor`, and Not
Just You keeps the `cursor` surface name and the `cursor-ide` service id.

This package does not install into the Grok Build Terminal UI (`grok`), which
loads plugins from its own directories.

## What It Provides

- A Not Just You status skill for AI service status checks.
- A bundled Not Just You MCP server configuration for status lookup and explicit local reporting setup.
- Public status lookups for community reports, installed-client signal aggregates, and official status summaries.
- Optional metadata-only local hook reporting for coarse Grok Build agent error events.

## Install

Not Just You is not yet listed on the Cursor Marketplace. The marketplace accepts
community plugin submissions, but listings require Cursor review. Until the
listing is approved, install the published package into the app's local plugin
directory, then restart the app or run **Developer: Reload Window**. Enterprise
teams may need an admin to allow local plugins.

```bash
mkdir -p ~/.cursor/plugins/local/notjustyou
npm pack @notjustyou/cursor-plugin@0.1.6
tar -xzf notjustyou-cursor-plugin-0.1.6.tgz -C ~/.cursor/plugins/local/notjustyou --strip-components=1
rm notjustyou-cursor-plugin-0.1.6.tgz
```

For local development, copy the package root from the Not Just You repository
and copy it again after each change. The app skips symlinks that point outside
`~/.cursor/plugins/local`.

```bash
mkdir -p ~/.cursor/plugins/local/notjustyou
cp -R packages/notjustyou-cursor-plugin/. ~/.cursor/plugins/local/notjustyou/
```

## Optional Local Hook Reporting

Install-only status lookup does not enable reporting. Hook reporting is
best-effort and only works when you explicitly opt in to local hook reporting
with a Not Just You `cli_hook` collector for `cursor-ide`.

The current public plugin manifest schema does not expose a stable
install-time consent prompt or plugin-owned user configuration field for this
reporting toggle. Until the app adds that surface, reporting setup is explicit
after install through the conversational setup skill/command or the CLI
fallback below.

You can ask the plugin to set up Not Just You reporting; the `setup-reporting`
skill explains the privacy boundary and asks for confirmation before calling
the bundled setup MCP tool.

```bash
njy enable cursor --quiet
```

That command registers an anonymous `cli_hook` collector, saves the token only
in the local Not Just You config file, and starts the localhost receiver in
send mode while preserving other already-enabled Not Just You hook reporting
surfaces. Keep the receiver running while you want automatic reports.
If the setup MCP tool is unavailable and you installed the CLI from npm but do
not have `njy` on your `PATH`, use:

```bash
npx -y @notjustyou/cli@0.3.8 enable cursor --quiet
```

To turn reporting off:

```bash
njy disable cursor --quiet
```

The plugin hook does not call public `/api/signals` directly. It forwards only
an allowlisted `stop` or `sessionEnd` local envelope to the localhost
receiver. The local adapter derives metadata-only `cursor-ide` signals without
receiving raw prompts, commands, outputs, file paths, emails, transcript paths,
or tool bodies.

Reporting is not a guaranteed outage detector. It can share coarse Grok Build agent
or session errors that reach local hooks, but it cannot report cases where
the app never starts, hooks are disabled, the local receiver is not configured,
or the user's network cannot reach Not Just You.
When automatic reporting cannot run, use the public Not Just You dashboard's
fallback manual community report control.

## Privacy Boundary

The status skill reads public aggregate status APIs through `@notjustyou/mcp`.
The setup MCP tools can write local reporting config after explicit
confirmation, but they do not submit signals directly or print collector
tokens or collector ids.

It does not send prompt text, request or response bodies, headers, API keys,
cookies, source files, diffs, clipboard content, exact IP addresses, account
emails, machine names, or local usernames.

Optional hook reporting sends only metadata-only failure signals through the
local Not Just You receiver when local hook opt-in is enabled. Raw hook
payloads are reduced by the plugin before forwarding; prompts, commands,
outputs, file paths, emails, transcript paths, and tool bodies are not stored,
queued, logged, or sent to Not Just You.
