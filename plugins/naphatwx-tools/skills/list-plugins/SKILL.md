---
name: list-plugins
description: List the plugins or extensions installed in the AI tool you run in (Claude Code, Codex, Antigravity CLI, Kiro) with versions, skills and commands. Use when the user says "list my plugins", "list my extensions" or "what plugins are installed".
allowed-tools: Bash, Read, Glob
---

## Pick the source

List the tool you run in, unless the user names another. Change nothing.

| Tool | Source |
|------|--------|
| Claude Code | the steps below |
| Codex | `codex plugin list --json` and `codex plugin marketplace list` |
| Antigravity CLI | `agy plugin list --json` |
| Kiro | `~/.kiro/powers/installed.json`, and the skill folders in `~/.kiro/skills/` and `.kiro/skills/` |

- Not Claude Code, and `apm` is on the machine → also run `apm list -g -t <codex | antigravity | kiro>` for the tool you run in: the tool's own list does not show what APM installed. Group those skills by package under "Installed with APM", and list no skill twice.
- Not Claude Code → get what the source gives, then go to step 4. Use the same format, leave out every field and table the source does not give, and write a skill the way that tool calls it.
- Never show `~/.claude` as another tool's plugins.

## Steps

1. **Read the installed plugins registry:**
    - Read `~/.claude/plugins/installed_plugins.json`
    - Each key is `{plugin}@{marketplace}` with a list of installs (one per scope). Extract per install: scope, version, `installPath`, install date, last updated, git commit SHA
    - An `installPath` that does not exist → Claude Code reads that plugin straight from a folder (e.g. one APM installed). Take its `readFromFolder` and `folderVersion` from `claude plugin list --json` and use them as the path and version. A field the registry does not have (e.g. the commit SHA) → leave its line out
    - Only these are installed. A folder in `cache/` with no entry here is a leftover, never an install
    - The user asks about one plugin → show only that plugin (no Marketplaces table). Not in the registry → say it is not installed

2. **List all registered marketplaces:**
    - List directories in `~/.claude/plugins/marketplaces/`
    - Add each marketplace in `~/.claude/plugins/known_marketplaces.json` whose source is a folder: it has no directory there
    - Get each one's source (`source.repo`, `source.url` or `source.path`, as written) from `~/.claude/plugins/known_marketplaces.json`

3. **For each installed plugin, list its contents:**
    - Use its `installPath`, or the folder from step 1. Read `.claude-plugin/plugin.json` there: use the `commands/` and `skills/` folders, plus any extra paths its `commands` and `skills` fields name (they add to the default folders, never replace them)
    - Commands: every `.md` file in the commands paths. The command name is the file name. Other files (e.g. `.toml`) are for other agents and are not Claude Code commands: skip them
    - Skills: only a folder with a `SKILL.md` directly inside `skills/` or inside a path the `skills` field names, or that path itself when it holds a `SKILL.md`. Look no deeper and nowhere else: test cases, examples and folders for other tools hold `SKILL.md` files that are not this plugin's skills. The skill name is the frontmatter `name`, else the folder name
    - Description: the whole frontmatter `description`, including folded (`>`, `|`) lines; cut to its first sentence in the table

4. **Display results in this format:**

    ```
    ## Marketplaces

    | Marketplace | Source |
    | ----------- | ------ |
    | {name}      | {url}  |

    ## Installed Plugins

    ### {plugin-name} (from {marketplace})

    - **Version:** {version}
    - **Installed:** {date}
    - **Last updated:** {date}
    - **Git commit:** {short SHA}

    #### Commands

    | Command | Description   |
    | ------- | ------------- |
    | /{plugin}:{name} | {description} |

    #### Skills

    | Skill  | Description   |
    | ------ | ------------- |
    | {name} | {description} |
    ```

