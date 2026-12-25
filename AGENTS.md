# AGENTS.md

## Layout

- `plugins/naphatwx-tools/skills/<name>/SKILL.md` is the single source for every tool. Edit only here.
- The plugin is written for Claude Code and also runs in Codex, Antigravity CLI and Kiro. Use Claude Code's features freely: `$ARGUMENTS`, `${CLAUDE_SKILL_DIR}`, AskUserQuestion, the Agent and Skill tools.
- `theme/other-tools.md` tells the other tools how to read those features. `node theme/sync.mjs` copies it into every `SKILL.md` between the `<!-- other-tools:start -->` and `<!-- other-tools:end -->` markers; `--check` fails when a skill uses one of those features and has no markers. Put them before the first `##` heading.
  - Never write a literal `$ARGUMENTS` or `${CLAUDE_SKILL_DIR}` in that note: Claude Code fills them in there too.
  - A Claude Code feature the note does not cover (session files, `claude ...` commands, status line, `context: fork`) → say in the skill what the other tools do instead.
- A skill with `disable-model-invocation: true` also needs `agents/openai.yaml` with `policy.allow_implicit_invocation: false` (Codex ignores the field) and the line "Run this skill only when the user asked for it. Otherwise stop." (Kiro has no such field; Antigravity CLI documents it only for its own plugins).
- Quote an `argument-hint` that starts with `[`: strict YAML parsers reject it.
- Frontmatter: `name` + `description` are required. Optional: `allowed-tools` (read-only commands only, never writes or MCP tools), `argument-hint`, `disable-model-invocation`, `user-invocable`, `context`, `background`.
- `context: fork` runs a skill in a fresh sub-agent that does not see the chat. Use it only for skills that ask the user nothing and return one report (e.g. `check-job`). It runs in the background by default; add `background: false` only when the skill needs a tool that background sub-agents lack.
- Refer to other skills by full name, e.g. the `naphatwx-tools:get-mr-diffs` skill.
- Paths an agent opens, runs or copies: `${CLAUDE_SKILL_DIR}/...` for the skill's own files, `${CLAUDE_SKILL_DIR}/../<skill>/...` for another skill's files.
- Sub-agents: name the type, `Explore` for read-only search, `general-purpose` for work that edits, runs commands or uses a browser.
- Skill folders: `scripts/` (code the agent runs), `references/` (docs loaded when needed), `assets/` (files that go into the output or the repo: templates, copied code, preview data), `agents/` (only `openai.yaml`, above), `evals/` (test cases, below). No other folder names.
- `skills/<name>/README.md` is for people; agents follow `SKILL.md` only. `assets/README.md` ships inside the generated folder.
- No filler text in any skill or template. Add no intro line, subtitle, legend or note that repeats a heading or explains what the page shows, and no section or example block the user did not ask for. Every page-making `SKILL.md` repeats this as a rule, because agents read only `SKILL.md`.
- Keep every skill, script, template and example generic, so it works in any project. Never name a real project, company, repo, branch, environment, URL, team or person; use placeholders (`my-app`, `main`, `Thing`, `pluto`). This covers names hidden inside code identifiers too. A skill reads project details from the project at run time (its guide, code, config), never from the skill itself. When porting from a project's own skill, keep the method and drop its project parts.
  - Exception: `evals/` may name real test targets (a build URL, an MR, a job), because a test needs a real thing to run on.
- Create or edit a skill with the `skill-creator` skill: draft or change it, run its `evals/` with and without the change, and review the results before you commit.
  - `evals/<case-name>/` holds `prompt.md`, `case.yaml` and one `graders/` file per check, in the layout `claude plugin eval` reads. Git-ignored: they stay on your machine and never ship with the plugin.
  - Test results go to `skill-workspace/` at the repo root (git-ignored), never into the skill folder.
- Task output: a skill that makes files for one feature (review-code, deployment-plan, design-feature, generate-use-case, generate-mock-ui, play-scenarios, retro, copy-reports, and any new one) finds the task with `ship-task/references/task-folder.md` and writes into `<task folder>/<its subfolder>`. No task → its own default place. Never guess the task from the branch or worktree.
- `plugins/naphatwx-tools/hooks/` holds the Claude Code hooks: response rules (always on) and herdr tab name (opt-in by `NAPHATWX_HERDR_TAB_NAME=1`). They are wired inline in `plugin.json`. Don't add a `hooks/hooks.json`: Claude auto-loads it too, and the hook would run twice.

## Theme

- Every HTML a skill makes uses one dark-only theme. No light theme, no toggle.
- Source: `theme/tokens.css` (colors, fonts, radius) and `theme/base.css` (element defaults).
- `node theme/sync.mjs` copies them into each template between `/* theme:tokens:start */ … end */` and `/* theme:base:start */ … end */` markers. Generated pages are copied out of the skill, so each template carries its own copy.
- Export PDF: `theme/pdf.css` (print rules, `.no-print`) syncs into `/* theme:pdf:start */ … end */`; `theme/pdf.js` (`addExportPdf(target, prepare)`) syncs into `/* theme:pdf-js:start */ … end */` inside a `<script>` or `.js` file. Every HTML template has both and calls `addExportPdf` once. With no target, Export PDF goes into the bottom-right `.float-bar` (one long box); put page tools in a `<div class="float-bar no-print">` before it. Page-specific print layout goes in its own `@media print`, outside the markers.
- Diagrams: `theme/diagram-labels.js` (`fitDiagramLabels`: each `.edge-label` box fits its rendered text) syncs into `/* theme:diagram-labels-js:start */ … end */`; `theme/diagram-embed.js` (Export PDF, 1:1 SVGs, the iframe embed contract) into `/* theme:diagram-embed-js:start */ … end */`. generate-diagram's `assets/embed.html` holds both, for diagram-design files.
- Opt-in shared blocks, each synced into `/* theme:<name>:start */ … end */` only where a page has the marker:
  - `report.css` (`report`): deployment-plan, smoke-test and e2e-test page shell, `.pill` + `.tone-*`, `.tools`, `.command code`.
  - `disclosure.css` (`disclosure`) + `slide.js` (`slide-js`, `slide(panel, open, instant)`): the `.disclosure` / `.disclosure-head` card and its 220ms slide. Used by the report pages and the mock and play scenario lists.
  - `scenario.css` (`scenario`): generate-mock-ui and play-scenarios index chrome (use-case rows, collapsible scenario list, frame, results).
  - `scenario-filter.css` (`scenario-filter`) + `scenario-filter.js` (`scenario-filter-js`, `addScenarioFilter(anchor, { rows, groups, storageKey, statuses, status, flag, title, sort, after })`): the sticky search + Status / Type / Kind / Core filter bar of the e2e report, the mock and play players and the design-feature overview. Rows carry `data-surface`, `data-kind`, `data-core`.
  - `page-head.css` (`page-head`): header row, `h1`, `.subtitle`, `.actions`, `.button` of the API contracts and ER pages.
  - `seq.css` (`seq`): sequence-diagram SVG parts, for the design-feature overview, the generate-diagram viewer and the generate-html-docs template.
- `theme/use-cases.d.ts` is the type of `use-cases.js` (`UseCase`, `Scenario`, `Acceptance`). `node theme/sync.mjs` copies it whole, as `use-cases.types.d.ts`, next to every `use-cases.js` a skill ships or reads (`TYPES_COPIES`). generate-use-case's `check.js` reads its field names and rejects any other field. Add or rename a field there first.
- `theme/layout-review.md` is the layout review brief (one fresh sub-agent per HTML file, in parallel). `node theme/sync.mjs` copies it whole into `references/layout-review.md` of every skill that writes HTML (`REVIEW_COPIES`). A new HTML skill gets added there and a "Review the layout" step before its reply.
- `.scenario-kind`, `.core-pill` and `.references-chip` live in `base.css`; their print rules in `pdf.css`.
- Scenario badge order, on every page that lists scenarios: status → surface (channel) tag → title → kind → core → refs chip. Skip a badge the page does not show; never reorder.
  - Before the title: badges about the whole row (did it pass, which channel).
  - After the title: traits, always-shown (kind) before optional (core). Buttons (refs chip) go last.
  - Each page-making `SKILL.md` that lists scenarios repeats this order.
- Radii: use `--radius` (6px), `--radius-md` (8px), `--radius-lg` (10px), `--radius-xl` (12px), never a raw px value.
- Change marks: `theme/diff.css` syncs into `/* theme:diff:start */ … end */`. One class set for every table or message card, HTML and SVG: `.table-card` (+ `.add` / `.drop` / `.change` / `.external`), `.table-card-head` (name first, then `.tag`), `.row` (+ `.add` / `.change` / `.drop`) with `.column`, `.type`, `.key`. Used by the design-feature overview, the API contracts page, the ER diagram and the generate-html-docs template.
- Every page with a `.float-bar` gets bottom padding from `theme/pdf.css` (`--float-space`), so the bar never hides the last line. A full-window page sets it back to 0 in its own CSS.
- Text size picker: `theme/font-size.css` syncs into `/* theme:font-size:start */ … end */` and `theme/font-size.js` (`addFontSize(target)`) into `/* theme:font-size-js:start */ … end */`, right after the pdf blocks. Every page that calls `addExportPdf` calls `addFontSize` just before it, so Export PDF stays last. Diagram pages show it only when opened on their own.
  - Sizes live in `theme/tokens.css` under `:root[data-fs]`. Only role tokens change: Small / Large set `--fs-body`, `--fs-meta`, `--fs-code`; Large also `--fs-tag`, `--fs-dia`, `--fs-dia-sub`. So templates size text by role, not by step (`--fs-sm`).
  - The choice is saved in `localStorage` (`naphatwx:font-size`), shared by every page, and followed live by other open pages and embedded frames.
- Browser storage keys (`localStorage`, `sessionStorage`): `naphatwx:<tool>:<scope>:<what>`, e.g. `naphatwx:play:<slug>:results`.
  - `<tool>`: `design`, `mock`, `play`, `deploy`, `e2e`, `gallery`, `docs`. `<scope>` is the feature slug, else the page data's id or name, else `location.pathname`; drop it for settings every page shares (`naphatwx:font-size`).
- Never edit between the markers. Edit `theme/`, then run `node theme/sync.mjs`.
- design-feature's `assets/mock`, `flowchart`, `sequence-diagram` and `database` are preview copies of the generate-mock-ui and generate-diagram templates. Edit the source, then run `node theme/sync.mjs`. Files that differ on purpose are listed in `OWN` in `theme/sync.mjs`.
- Run `node theme/sync.mjs --check` before committing. It fails on drift, on any hex color that is not a theme color, and on text tokens below 4.5:1 contrast.
- Template CSS uses `var(--token)` only. Standalone `.svg` files use the theme hex values.
- Exception: mock screens (`mock/page|shared|contract`) use the target app's own design system.
- Review layout changes in `theme/gallery/index.html`: every template, live at 1300, 1920 and 2560px.
- The deployment-plan, smoke and e2e examples are built from `theme/gallery/data/`. Run `node theme/gallery/build.mjs` after changing those templates.

## Manifests

| File | Tool |
|------|------|
| `apm.yml` | [APM](https://github.com/microsoft/apm) marketplace, the source of `marketplace.json` |
| `plugins/naphatwx-tools/apm.yml` | APM package |
| `plugins/naphatwx-tools/.claude-plugin/plugin.json` | Claude Code plugin (lists each skill) |
| `.claude-plugin/marketplace.json` | Marketplace that APM, Claude Code and Codex read. Built by `apm pack`; never edit it |

- APM installs the skills for every tool. Never add `targets:` to an `apm.yml`: the user picks the tool with `--target`.
- Keep the skills in `skills/`, not in `.apm/`: Claude Code and Codex also install this plugin without APM.
- The README tells users to install for the whole account only (`-g`). Never add steps for a project install.
- Hooks are written for Claude Code. APM also copies them to Codex and Kiro. Do not add `hooks/hooks.json` for another tool: Claude Code loads it too.
- `docs/claude-code-only.md` is the history of 1.9.333, when the other tools were dropped.

## Versioning Rule

When any skill or hook is added, updated, or removed, you **must** bump the `version` field (patch increment) in all three:

1. `plugins/naphatwx-tools/.claude-plugin/plugin.json`
2. `plugins/naphatwx-tools/apm.yml`
3. `apm.yml`

All three files must always have matching versions. Then run `apm pack` to rebuild `marketplace.json`, and `apm pack --check-versions --check-clean` before committing. That check does not read `plugin.json`.

A README-only change needs no version bump. A `SKILL.md` change (including moving a diagram out to the README) still bumps all three.

When adding or removing a skill, also update the `skills` list in `plugins/naphatwx-tools/.claude-plugin/plugin.json`.
