# How to Install naphatwx-tools

A plugin for Claude Code that also works in Codex, Antigravity CLI and Kiro. Every tool is a skill (`SKILL.md`) under `plugins/naphatwx-tools/skills/`.

## 🧰 Skills

Each skill folder has a `README.md` with diagrams of how it works.

| Skill | What it does |
|-------|--------------|
| [ship-task](plugins/naphatwx-tools/skills/ship-task/) | Carry one task from idea to a merge-ready branch: spec, code, your review, tests, AI review, docs, pre-merge gate |
| [ship-task-with-speckit](plugins/naphatwx-tools/skills/ship-task-with-speckit/) | The ship-task phases with Spec Kit writing the plan and the code; `setup` installs Spec Kit core in a repo |
| [design-feature](plugins/naphatwx-tools/skills/design-feature/) | Plan a feature as a browsable HTML folder: acceptance criteria, use cases, diagrams, scenarios, database and API changes |
| [generate-use-case](plugins/naphatwx-tools/skills/generate-use-case/) | Write a feature's use cases and scenarios to one `use-cases.js` file |
| [generate-diagram](plugins/naphatwx-tools/skills/generate-diagram/) | Draw one flowchart, sequence diagram or ER diagram as a local file |
| [generate-mock-ui](plugins/naphatwx-tools/skills/generate-mock-ui/) | Build a clickable mock UI in the app's real design system, with every edge state |
| [play-scenarios](plugins/naphatwx-tools/skills/play-scenarios/) | Play a feature's scenarios by hand on the real running app, with Pass / Fail |
| [e2e-test](plugins/naphatwx-tools/skills/e2e-test/) | Test every scenario of a feature (UI in the browser, API by request, MCP by an AI agent), with a fresh-agent review and one HTML report |
| [smoke-test](plugins/naphatwx-tools/skills/smoke-test/) | Check after a deploy that every service in a real flow still reaches the next one |
| [deployment-plan](plugins/naphatwx-tools/skills/deployment-plan/) | Build a deployment plan as a clickable HTML checklist, split into Pre-deploy and Post-deploy |
| [copy-reports](plugins/naphatwx-tools/skills/copy-reports/) | Copy e2e, smoke and deployment-plan output from a worktree into the task folder |
| [review-code](plugins/naphatwx-tools/skills/review-code/) | Review only the changed lines of staged changes, files or a GitLab MR |
| [get-mr-diffs](plugins/naphatwx-tools/skills/get-mr-diffs/) | Helper: fetch a GitLab MR diff, local git first, else GitLab MCP |
| [generate-changelog](plugins/naphatwx-tools/skills/generate-changelog/) | Write a short changelog from a GitLab MR diff, as one copy-paste code block |
| [create-merge-request](plugins/naphatwx-tools/skills/create-merge-request/) | Open a GitLab MR for the current branch: target from your guide or asked, you as assignee, delete source branch on |
| [update-merge-request](plugins/naphatwx-tools/skills/update-merge-request/) | Rewrite a GitLab MR's title and description from its diff, and save them |
| [commit-staged-changes](plugins/naphatwx-tools/skills/commit-staged-changes/) | Commit staged changes with a conventional commit message written from the diff |
| [check-job](plugins/naphatwx-tools/skills/check-job/) | Watch a Jenkins build until it ends, then explain any failure |
| [summarize-weekly-work](plugins/naphatwx-tools/skills/summarize-weekly-work/) | Sum up your git commits into up to 5 weekly achievement items |
| [wrap-up-day](plugins/naphatwx-tools/skills/wrap-up-day/) | Write what you did in one day to `~/logs/`, grouped by workspace, from sessions and git |
| [write-user-guide](plugins/naphatwx-tools/skills/write-user-guide/) | Write a markdown user guide for a feature, in plain words for end users |
| [generate-html-docs](plugins/naphatwx-tools/skills/generate-html-docs/) | Make a single-file HTML docs page in the naphatwx theme, with a numbered section rail and search |
| [generate-html-slides](plugins/naphatwx-tools/skills/generate-html-slides/) | Make a single-file full-window HTML slide deck |
| [list-plugins](plugins/naphatwx-tools/skills/list-plugins/) | List the plugins or extensions installed in the AI tool you run in |
| [setup-device](plugins/naphatwx-tools/skills/setup-device/) | Install the MCP servers and plugins these skills use, for Claude Code; you paste the secrets |

---

## Prerequisites

- **Git** installed.
- **Claude Code**, **Codex**, **Antigravity CLI** or **Kiro** installed.

---

## 📥 Installation

### Claude Code

Register this repository as a plugin marketplace, then install the plugin.

> **Note:** Use the HTTPS URL (not SSH) to ensure compatibility.

```bash
/plugin marketplace add https://github.com/naphatwx/naphatwx-tools.git
/plugin install naphatwx-tools@naphatwx-marketplace
```

### Codex

```bash
codex plugin marketplace add https://github.com/naphatwx/naphatwx-tools.git
codex plugin add naphatwx-tools@naphatwx-marketplace
```

### Antigravity CLI

Written from its docs, not tested yet. It replaces Gemini CLI, which no longer accepts personal accounts ([migration guide](https://antigravity.google/docs/cli/gcli-migration)).

```bash
git clone https://github.com/naphatwx/naphatwx-tools.git
agy plugin install "$PWD/naphatwx-tools/plugins/naphatwx-tools"
```

To update, run `git pull` in the clone and install again: Antigravity CLI keeps its own copy.

### Kiro

Link every skill folder into your Kiro skills folder. Run it again after an update that adds a skill.

```bash
git clone https://github.com/naphatwx/naphatwx-tools.git
mkdir -p ~/.kiro/skills
ln -sfn "$PWD"/naphatwx-tools/plugins/naphatwx-tools/skills/* ~/.kiro/skills/
```

### What differs outside Claude Code

| | Codex | Antigravity CLI (not tested) | Kiro |
|---|---|---|---|
| Start a skill by name | `$ship-task` | `/ship-task` | `/ship-task` |
| The 6 skills only you may start (`ship-task`, `ship-task-with-speckit`, `update-merge-request`, `commit-staged-changes`, `copy-reports`, `setup-device`) | blocked for the model | blocked for the model | a line in the skill asks the model not to, and Kiro asks before it loads a skill |
| `retro`, `wrap-up-day` | git data only, no times | git data only, no times | git data only, no times |
| `setup-device` | sets up Claude Code | sets up Claude Code | sets up Claude Code |
| The browser check of a generated page | the sandbox stops Chrome: approve the command when Codex asks | not tested | works |
| The hooks below | no | no | no |

You let Kiro load every skill without asking? This rule in `~/.kiro/settings/permissions.yaml` keeps the question for the 6 skills:

```yaml
rules:
  - capability: skill
    match: ["ship-task", "ship-task-with-speckit", "update-merge-request", "commit-staged-changes", "copy-reports", "setup-device"]
    effect: ask
```

### MCP servers

Some skills call MCP servers (GitLab, Jenkins). `setup-device` installs them for Claude Code. In another tool, add them yourself.

---

## 🧩 Response Rules Hook

Claude Code only.

The plugin ships a hook that injects chat formatting rules (plain language, short answers). It is always on.

- Full rules: `plugins/naphatwx-tools/hooks/response-rules.md` (loaded once at session start).
- A short reminder is added to every prompt.

## 🏷️ Herdr Tab Name Hook

When Claude Code runs inside [herdr](https://herdr.dev), the herdr tab takes the Claude session name. It is **off by default**.

To turn it on, add this to your `~/.claude/settings.json` and start a new session:

```json
{
    "env": {
        "NAPHATWX_HERDR_TAB_NAME": "1"
    }
}
```

- Name: the title Claude shows in the terminal title: the `/rename` title, else Claude's auto title. The hook reads it from herdr, not from the transcript.
- Updates at session start and when Claude ends a reply, and only renames when the title changed. A `/rename` shows on the next reply end.
- Renames only the tab Claude runs in (`$HERDR_TAB_ID`). Outside herdr it does nothing.
- Needs `bash`, `sed` and herdr. Tested on macOS.
- Script: `plugins/naphatwx-tools/hooks/herdr-tab-name.sh`.
