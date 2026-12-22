# setup-device

Installs your tools by group on a new or existing machine: prerequisites first, then the tools. You paste the secrets yourself.

## When to use it

- A new laptop, or a teammate setting up.
- You want to check what is missing, or update what is there.
- Say: "set up this device", "install my tools", "install the editor tools", "update my MCP servers".

## What it installs

It asks which groups first: `dev`, `editor` or both.

| Prerequisite | Through | Version | Group |
|--------------|---------|---------|-------|
| Homebrew | its own installer | latest | dev, editor |
| ffmpeg | Homebrew | latest | editor |
| uv | its own installer | latest | dev, editor |
| Node + npm | nvm | 24 LTS | dev, editor |
| Python | uv | 3.14 | dev |
| Java | SDKMAN | 25 LTS (Temurin) | dev |

It installs a missing version manager first, and only adds versions: it never removes one or touches the OS Python.

**Dev**

| Tool | Kind | Used by |
|------|------|---------|
| [gitlab-mcp](https://github.com/zereight/gitlab-mcp) | MCP | `naphatwx-tools:review-code`, `naphatwx-tools:get-mr-diffs`, `naphatwx-tools:generate-changelog`, `naphatwx-tools:update-merge-request`, `naphatwx-tools:deployment-plan` |
| [mcp-jenkins](https://github.com/lanbaoshen/mcp-jenkins) | MCP | `naphatwx-tools:check-job` |
| [omnisql-mcp](https://github.com/srthkdev/omnisql-mcp) | MCP | database questions |
| [playwright-mcp](https://github.com/microsoft/playwright-mcp) | MCP | browser automation for Claude Code |
| [playwright-cli](https://github.com/microsoft/playwright-cli) | CLI + skills | browser automation for Claude Code |
| [playwright](https://github.com/microsoft/playwright) | npm library, global + chromium | browser automation scripts |
| [apm](https://github.com/microsoft/apm) | CLI | installing and locking agent skills, plugins and MCP servers per project |
| [diagram-design](https://github.com/cathrynlavery/diagram-design) | plugin | diagrams |
| [mattpocock skills](https://github.com/mattpocock/skills) | plugin | `naphatwx-tools:ship-task` (grilling) |
| [ponytail](https://github.com/DietrichGebert/ponytail) | plugin | smallest-change coding style |
| [ui-ux-pro-max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) | plugin, opt-in | UI design |
| [impeccable](https://github.com/pbakaus/impeccable) | plugin, opt-in | UI review |
| [Mobbin](https://mobbin.com/mcp) | MCP, opt-in | real app UI references |
| [maestro](https://github.com/mobile-dev-inc/maestro) | CLI + MCP, opt-in | mobile and web UI flow tests (needs Java 17+) |
| [modern-web-guidance](https://github.com/GoogleChrome/modern-web-guidance) | plugin, opt-in | modern web best practices |
| [spec-kit](https://github.com/github/spec-kit) | CLI, opt-in | spec-driven development (`specify init` per repo) |
| [caveman](https://github.com/JuliusBrussee/caveman) | plugin, opt-in | short replies |

Opt-in tools are offered but never selected by default.

It adds Anthropic's [`claude-plugins-official`](https://github.com/anthropics/claude-plugins-official) marketplace by default; adding it installs no plugin. From it, only `mattpocock-skills` installs by default; any other plugin there is opt-in.

**Editor**

| Tool | Kind | Install |
|------|------|---------|
| [yt-dlp](https://github.com/yt-dlp/yt-dlp) | CLI | `uv tool`, set to use Node for YouTube |
| [whisper](https://github.com/openai/whisper) | CLI | `uv tool`, Python 3.12, large PyTorch download |
| [remotion](https://github.com/remotion-dev/remotion) | Claude Code skills | `npx skills`, global |
| [hyperframes](https://github.com/heygen-com/hyperframes) | Claude Code skills | `npx skills`, global; asks before `media-use` |

## How it works

```mermaid
graph TD
    A[check: runtimes, MCP name + status, plugin list] --> B{mode}
    B -->|check| R[report table]
    B -->|install| G[ask: groups dev / editor]
    B -->|update| U[read each tool's docs, then run its update command]
    G --> Q[ask: tools, envs, hosts, connections, defaults]
    Q --> D[read each tool's docs: command or config changed? ask which to use]
    D --> P[prerequisites of the chosen groups, each once: manager first, then the version]
    P --> I[install tools; MCP servers get PASTE_ placeholders]
    I --> S[dev only: you paste secrets into ~/.claude.json]
    S --> V[grep PASTE_ count, mcp list] --> R
    U --> R
```

- MCP servers are named `<tool>-<env>-mcp` at user scope: `gitlab-prod-mcp`, `jenkins-prod-mcp`, `omnisql-local-mcp`. Mobbin has no envs: `mobbin-mcp`, signed in through `/mcp`.
- It never sees your tokens. It never overwrites a server or plugin you already have.
- It reads `claude mcp list` as name and status only, so a token in a server's args never shows.
- The Jenkins token goes in an env var, not in the command args, so `ps` does not show it.

## Input → output

```
setup-device [all | dev | editor | <tool or prerequisite> ...] [check | update]
```

Output: a table per group and tool (installed, already there, updated, needs secret, skipped, failed) and the steps left for you.

To add a tool, edit `references/tools.md`.
