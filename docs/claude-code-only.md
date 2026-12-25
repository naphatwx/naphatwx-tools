# Claude Code Only (1.9.333)

> History. Since 1.9.374 the plugin supports Codex and Kiro again, and Antigravity CLI in place of Gemini CLI (since 1.9.375 installed with APM), in another way: the skills keep their Claude Code wording, and one synced note (`theme/other-tools.md`) tells the other tools how to read it. The rules are in `AGENTS.md`.

In 1.9.333 the plugin dropped support for every agent except Claude Code. This file lists what changed, so it can be undone later.

## Fastest rollback

The last version that worked in every agent is commit `40a5e7b` (1.9.332).

- Restore the removed files: `git checkout 40a5e7b -- .agents plugins/naphatwx-tools/.codex-plugin plugins/naphatwx-tools/gemini-extension.json plugins/naphatwx-tools/skills/ship-task-with-speckit/references/roles.md plugins/naphatwx-tools/skills/ship-task-with-speckit/references/profile.md`
- Then redo the "Rules removed" below by hand, or revert the whole change commit and replay later skill fixes on top.

## Files removed

| File | Was for |
|---|---|
| `.agents/plugins/marketplace.json` | Codex marketplace |
| `plugins/naphatwx-tools/.codex-plugin/plugin.json` | Codex plugin |
| `plugins/naphatwx-tools/gemini-extension.json` | Gemini CLI extension |
| `ship-task-with-speckit/references/roles.md`, `profile.md` | Synced copies of ship-task's files (`FLOW_COPIES` in `theme/sync.mjs`), so the folder worked alone under `npx skills add` |

## Repo files changed

- `README.md`: removed the Codex, Gemini and `npx skills add` install sections and the "works in Claude Code only" notes.
- `AGENTS.md`:
  - Manifests table and Versioning Rule cut from 4 files to 2.
  - Rules removed: "keep skill bodies agent-neutral", "give a fallback for `$ARGUMENTS`", "refer to skills by bare name", "`npx skills add` installs one folder only".
  - Rules added: full skill names, `${CLAUDE_SKILL_DIR}` paths, named sub-agent types, read-only `allowed-tools`.
- `theme/sync.mjs`: header comment updated; `FLOW_COPIES` block removed.
- `theme/layout-review.md` (and its 9 synced copies): removed the "can't spawn sub-agents → review yourself" fallback; the reviewer is a `general-purpose` agent.

## Rules removed from the skills

Each item was applied across all skills. To support other agents again, add these back.

| Claude-only now | Before (agent-neutral) |
|---|---|
| `$ARGUMENTS` only | Plus a line: "If `$ARGUMENTS` above is not filled in (agents other than Claude Code), use the text the user gave with this request as the input." |
| "Ask with AskUserQuestion" | "Use AskUserQuestion when the agent has it" |
| Spawn an `Explore` / `general-purpose` agent | Plus "The agent can't spawn sub-agents → do it yourself, one after the other" |
| `naphatwx-tools:<name>` | "the `<name>` skill (`naphatwx-tools:<name>` in Claude Code)" |
| `${CLAUDE_SKILL_DIR}/...`, `${CLAUDE_SKILL_DIR}/../<skill>/...` | `<this skill's folder>/...`, `assets/...`, `../<skill>/...` |
| `allowed-tools` frontmatter (read-only git commands) | None (other agents ignore it, so it can stay) |
| ship-task-with-speckit reads ship-task's `references/roles.md` and `profile.md` | Its own synced copies |
| setup-device sets up Claude Code only | Also Codex columns and install lines in `references/tools.md` |

## Kept on purpose

- Theme blocks inside templates, `use-cases.types.d.ts` and design-feature's preview copies. Generated pages are copied out of the skill, so they still need their own copies.
- `references/layout-review.md` in 9 skills (`REVIEW_COPIES`). One shared copy would need `theme/` moved inside the plugin.

## Per-skill changes

Every skill: removed the `$ARGUMENTS` fallback line, used full `naphatwx-tools:<name>` names, and dropped "Files in the skill folder" / "Related skills" from its README.

| Skill | Other changes |
|---|---|
| ship-task | `${CLAUDE_SKILL_DIR}` paths; removed "Agents without sub-agents"; `Explore` sub-agents in `references/plan.md`; read-only git `allowed-tools` |
| ship-task-with-speckit | Reads ship-task's `roles.md` / `profile.md`; removed "Agents without sub-agents"; `references/setup.md` no longer asks which agent and always runs `specify init --integration claude`; read-only git `allowed-tools` |
| review-code, get-mr-diffs, update-merge-request, generate-changelog | Runs `naphatwx-tools:get-mr-diffs` with the Skill tool; get-mr-diffs gets `Bash(git remote get-url:*)` |
| create-merge-request | Direct AskUserQuestion; read-only git `allowed-tools` |
| commit-staged-changes, check-job | README only (plus the fallback line in check-job) |
| summarize-weekly-work | "in parallel when the agent can" → "in parallel" |
| list-plugins | README only |
| setup-device | Codex lines and columns removed from `SKILL.md`, `references/tools.md`, `README.md` (its Files table became one line); "restart Claude Code"; `allowed-tools` for `claude --version` / `claude plugin list` |
| design-feature | Fan-out uses `general-purpose` sub-agents (no "can't spawn" path); `${CLAUDE_SKILL_DIR}` paths, also to generate-use-case and generate-mock-ui scripts |
| generate-use-case | `Explore` sub-agents for the code trace; `${CLAUDE_SKILL_DIR}` paths |
| generate-mock-ui | `${CLAUDE_SKILL_DIR}` paths; `references/mock-review.md` lost its "no sub-agents" fallback; `general-purpose` fix and review agents |
| play-scenarios | "your AI agent" → "Claude Code" in `SKILL.md`, `assets/index.html`, `assets/live.js` (MCP setup is `claude mcp add`), `scripts/check-live.js`, READMEs |
| e2e-test | `${CLAUDE_SKILL_DIR}` paths; named `general-purpose` agents in its references; removed "No sub-agents → do it yourself"; read-only `allowed-tools` |
| smoke-test | `${CLAUDE_SKILL_DIR}` paths; `Explore` per flow; removed "Agents with no sub-agents"; read-only `allowed-tools` |
| deployment-plan | `${CLAUDE_SKILL_DIR}` paths; read-only git `allowed-tools` |
| copy-reports | Script path `${CLAUDE_SKILL_DIR}/scripts/copy-reports.sh` |
| generate-diagram, generate-html-docs, generate-html-slides | `${CLAUDE_SKILL_DIR}` paths; generate-diagram asks with AskUserQuestion directly; generate-html-docs always reads generate-diagram's references (no "when installed" check) |
| write-user-guide | Asks with AskUserQuestion directly |

To undo a single skill: `git diff 40a5e7b -- plugins/naphatwx-tools/skills/<name>` shows exactly what changed.
