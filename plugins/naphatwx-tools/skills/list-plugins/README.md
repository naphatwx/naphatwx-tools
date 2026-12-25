# list-plugins

Lists the plugins or extensions of the AI tool you run it in (Claude Code, Codex, Antigravity CLI, Kiro), with versions, skills and commands.

## When to use it

- You want to see which plugins and versions are installed.
- You want each plugin's skills and commands with their descriptions.
- Say: "list my plugins", "what plugins are installed".

| You want | Use instead |
|----------|-------------|
| A styled HTML page about a topic | `naphatwx-tools:generate-html-docs` |
| A user guide for a feature | `naphatwx-tools:write-user-guide` |

## How it works

In Claude Code it reads the local plugin folders, as below. In Codex and Antigravity CLI it runs their own list command; in Kiro it reads `~/.kiro`. In those three it also lists what APM installed. It changes nothing.

```mermaid
graph TD
    R["~/.claude/plugins/installed_plugins.json"] --> P[name, marketplace, version, dates, git SHA]
    M["~/.claude/plugins/marketplaces/#lt;name#gt;/README.md"] --> MS[marketplace source URL]
    P --> C["~/.claude/plugins/cache/#lt;marketplace#gt;/#lt;plugin#gt;/#lt;version#gt;/"]
    C --> CM["commands/*.md: first 5 lines"]
    C --> SK["skills/*/SKILL.md: first 5 lines"]
    MS & P & CM & SK --> OUT[markdown tables]
```

## Input → output

Input: none.

Output: a chat reply.

```
## Marketplaces            table: Marketplace | Source
## Installed Plugins
### <plugin> (from <marketplace>)
    Version, Installed, Last updated, Git commit
    #### Commands           table: Command | Description
    #### Skills             table: Skill | Description
```
