---
name: list-plugins
description: List installed Claude Code plugins and marketplaces with versions, skills and commands. Use when the user says "list my plugins" or "what plugins are installed".
allowed-tools: Bash, Read, Glob
---

## Steps

1. **Read the installed plugins registry:**
    - Read `~/.claude/plugins/installed_plugins.json`
    - Each key is `{plugin}@{marketplace}` with a list of installs (one per scope). Extract per install: scope, version, `installPath`, install date, last updated, git commit SHA
    - Only these are installed. A folder in `cache/` with no entry here is a leftover, never an install
    - The user asks about one plugin → show only that plugin (no Marketplaces table). Not in the registry → say it is not installed

2. **List all registered marketplaces:**
    - List directories in `~/.claude/plugins/marketplaces/`
    - Get each one's source (`source.repo` or `source.url`, as written) from `~/.claude/plugins/known_marketplaces.json`

3. **For each installed plugin, list its contents:**
    - Use its `installPath`. Read `.claude-plugin/plugin.json` there: use the `commands/` and `skills/` folders, plus any extra paths its `commands` and `skills` fields name (they add to the default folders, never replace them)
    - Commands: every `.md` file in the commands paths. The command name is the file name. Other files (e.g. `.toml`) are for other agents and are not Claude Code commands: skip them
    - Skills: every folder with a `SKILL.md`. The skill name is the frontmatter `name`, else the folder name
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

