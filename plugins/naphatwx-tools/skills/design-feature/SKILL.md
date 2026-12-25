---
name: design-feature
description: Plan a feature as a browsable HTML folder (acceptance criteria, use cases with their flow diagrams and scenarios, database and API changes, open questions) from a spec or idea. Use when the user says "design this feature" or "plan this spec folder". The full plan; one diagram is naphatwx-tools:generate-diagram, a mock alone is naphatwx-tools:generate-mock-ui.
argument-hint: <spec-folder | task number | feature description> [output-path]
---

# Feature Plan Generator

Turn a spec, ticket or idea into a plan folder people can open in a browser.

```
<output>/
├── overview.html              entry page: every topic, every diagram
├── assets/                    overview.css + overview.js, copied from the template unchanged
├── flowchart/                 each use case's flow: steps, decisions, loops
│   ├── 01-<uc-slug>.svg       one use case = one file (.html when drawn by diagram-design)
│   └── 02-<uc-slug>.svg
├── sequence-diagram/          how each use case's services talk
│   ├── render.js              draws each sequence as inline SVG (manual mode only)
│   ├── 01-<uc-slug>.js        same NN-<uc-slug> as its flowchart (.html when drawn by diagram-design)
│   └── 02-<uc-slug>.js
├── database/
│   └── er-diagram.html        every related table and FK, opened from the Database section
├── api/
│   └── contracts.html         every related API with its full request and response, opened from the API section
├── use-cases.js               use cases, scenarios and acceptance criteria, by the `naphatwx-tools:generate-use-case` skill; the Acceptance criteria
│                              section and each use case's Scenarios view are generated from it
└── mock/                      optional mock by the `naphatwx-tools:generate-mock-ui` skill
    └── shared/scenario-play.js   how to play each scenario; adds the Play links
```

Scripts in `${CLAUDE_SKILL_DIR}/scripts/` (Node, no install):

| Script | Does |
|--------|------|
| `scenarios-panels.js <output>` | writes every use case's "Scenarios (N)" view from `use-cases.js`, with Play links from `mock/shared/scenario-play.js` when a mock exists, plus the search + Type / Kind / Core filter bar; prints the counts |
| `acceptance-section.js <output>` | writes the Acceptance criteria section from `use-cases.js`: each criterion with the scenarios that cite it, per channel, and every gap; prints the coverage |
| `publish-copy.js <output> <copy-dir>` | builds a copy that works as a claude.ai Artifact (step 8) and prints the publish arguments |

Every diagram is drawn by the `naphatwx-tools:generate-diagram` skill: it uses diagram-design when installed, else its own templates. This skill picks the **mode** once (step 2) so all diagrams match, and embeds what it returns:

| Mode | When | Flowchart file | Sequence file | Embedded in `overview.html` as |
|------|------|----------------|---------------|--------------------------------|
| diagram-design | the `diagram-design:diagram-design` skill is available | `flowchart/NN-<slug>.html` | `sequence-diagram/NN-<slug>.html` | `<iframe class="diagram-frame">` |
| manual | no `diagram-design:diagram-design` skill | `flowchart/NN-<slug>.html` | `sequence-diagram/NN-<slug>.js` | `<iframe class="diagram-frame">` / `render.js` |

The ER diagram is its own page in both modes (`database/er-diagram.html`), opened from the Database section. So is the API contracts board (`api/contracts.html`), opened from the API section.

<!-- other-tools:start (synced from theme/other-tools.md, do not edit here) -->
**Not in Claude Code** (Codex, Antigravity CLI, Kiro)? Read this skill, and every file it points to, this way:

- `ARGUMENTS` placeholder not filled in → it is the text the user gave with this request, or empty when there is none.
- `CLAUDE_SKILL_DIR` placeholder not filled in → it is the folder that holds this `SKILL.md`. Put in its full path before you run a command or pass the path on.
- `<plugin>:<name>` is the `<name>` skill, and the Skill tool is your own way to run a skill. No such way → read `<name>/SKILL.md` in the folder next to this skill's folder and follow it. Not there → tell the user which skill to install, and stop if the step needs it.
- AskUserQuestion is your own tool for asking the user. None → ask in chat and wait for the answer.
- `Explore` is a read-only search sub-agent, `general-purpose` one that can use every tool. You can't start a sub-agent, or you are one → do its work yourself with the same prompt, one after the other, and say so in the reply. SendMessage can't reach a sub-agent → start a new one with the same brief.
- The sandbox blocks the network, a browser or a folder → ask the user to allow it. Never report the block as a result of the work.
<!-- other-tools:end -->

## User Input

```text
$ARGUMENTS
```

**Expected format:** `<spec-folder | task number | feature description> [output-path]`

- A spec folder or file, from any spec tool → read it as the source of truth.
- A plain description → plan from it, and mark every unknown as **TBD**. Never invent endpoints, tables or fields.
- No output path:
    - Input is a spec folder (a task folder is one) → write to `<spec-folder>/plan/`.
    - Otherwise find the task folder as `${CLAUDE_SKILL_DIR}/../ship-task/references/task-folder.md` says. A task → read its files as the spec, write to `<task folder>/plan/`. No task → write to `plans/<feature-slug>/` at the project root.

## Hard Rules

1. `overview.html` starts from `${CLAUDE_SKILL_DIR}/assets/overview.html`. Its styles and script live in `${CLAUDE_SKILL_DIR}/assets/assets/overview.css` and `overview.js`: copy them unchanged, and keep the rail, its search, the rail edge button, the floating tools and the shortcut sheet (`#keys`) markup. Pages are always dark, in the Quiet Sheet theme: its colors are the `/* theme:tokens */` block at the top of `overview.css` (one blue accent; green, amber and red only mark the diffs + ~ −). Use `var(--token)`, never a hex. Don't edit between the `theme:` markers: change `theme/` in this plugin's repo and run `node theme/sync.mjs`. Dark only: add no light theme, theme toggle or other palette. The floating tools hold an **Export PDF** button (synced `theme:pdf` blocks): it loads every diagram frame, then opens the print dialog; the PDF shows every section and every use case view. Diagrams use the same palette and paper (the `naphatwx-tools:generate-diagram` skill sets it).
    - Rail: always open on the left, numbered `01`–`08`, with use cases, changed tables and changed APIs nested as `UC<n>` / `5.N` / `6.N`. The round edge button or `[` hides it; `/` focuses its search.
    - Keep the skip link (`.skip` → `#sheet`) as the first element of `<body>`.
2. **Every use case has both diagrams** (they draw its flow): `flowchart/NN-<slug>` (its logic) and `sequence-diagram/NN-<slug>` (how its services talk), same `NN-<slug>`. Never paste SVG into `overview.html`.
3. Each use case is one `<section class="slide use-case" id="uc-NN">` with four view buttons (disclosure buttons in a `role="group"` `.views` row: Flowchart, Sequence, Rules, Scenarios, each `aria-expanded` + `aria-controls`) and their four panels (`role="region"`), all closed by default (`aria-expanded="false"`, every `.panel` `hidden`). A click opens one panel at a time; a second click closes it.
    - Diagrams show real values, not generic words: every decision, call, write and error node names its permission key, field value, RPC, table op or code from the brief (see the `naphatwx-tools:generate-diagram` flowchart reference), in simple words, not symbols (`not in`, not `∉`; `and 2 more`, not `+2`).
    - Manual mode: the flowchart is an `<iframe class="diagram-frame">`; every sequence file calls `SeqDiagrams.define()`, is loaded by a `<script src>` at the end of `overview.html`, and is drawn into `<div class="sequence" data-flow="NN-<slug>">`.
    - diagram-design mode: each `.html` is embedded by an `<iframe class="diagram-frame">`. Its page kit (the `naphatwx-tools:generate-diagram` skill adds it) hides the file's own eyebrow and title inside the frame and draws the diagram at 1:1.
    - Step details never sit inside a diagram: they go on the page right after the `.sequence` box (manual: `render.js` adds them).
4. Every rail link `href="#id"` (`.rail-list a`, nested ones included) matches a real `id` on the page.
5. Every mock link (into `mock/`) opens in a new tab: `target="_blank" rel="noopener"`. This is for the local folder; the published copy drops it (step 8).
6. No external scripts, styles or fonts in `overview.html` or the diagram files: text uses the OS font. `assets/`, `render.js` and the diagram files are local.
7. Every name (RPC, endpoint, table, field, job) comes from the source. Unknown → write `TBD`.
8. Only the main agent edits `overview.html`. Sub-agents write their own files plus an HTML fragment under `<output>/.parts/`; the main agent merges the fragments and deletes `.parts/`.
9. Use cases, scenarios and acceptance criteria are written only by the `naphatwx-tools:generate-use-case` skill to `<output>/use-cases.js`. Two scripts build from it, and their output is never typed by hand, so it can't drift from the mock or the tests:
    - `scripts/scenarios-panels.js`: each use case's Scenarios button and panel.
    - `scripts/acceptance-section.js`: the Acceptance criteria section, between its `acceptance:start` / `acceptance:end` markers.
    - Every count you report (scenarios per use case, total, acceptance coverage) comes from a script's output, never an estimate.
10. `overview.css` stays a template copy: add no class to it and no inline `style=` to `overview.html`. The generated views use its classes: `.channel-tag` (channel tag), `.scenario-kind` (scenario kind), `.core-pill` (core scenario), `#scenario-filter` (filter bar), `.aside.not-applicable` (n/a reason), `.acceptance-table` / `.acceptance-cover` / `.acceptance-gap` (Acceptance criteria) and `.nowrap` (Play cells).
11. **No filler text.** Add only the parts this skill lists. No intro line, subtitle, legend or note that repeats a heading or explains what the page shows. No extra section or example block the user did not ask for.

## Workflow

### 1. Read the source

- Read the spec folder: spec, plan, data model, contracts, research, decisions.
- Extract:
    - Summary, key decisions, in scope / out of scope.
    - **Use cases**: each goal a user wants to reach, named verb + object ("Create a thing"). A step shared by several goals ("Open the form") or a refusal / timeout path is not a use case: it is a scenario of the goal it belongs to.
    - Decisions: each yes / no point the user or system hits (member? valid? retry?), with where each branch goes and the **real value** it checks: permission key (`things.create`), field + passing values (`status = AVAILABLE`), enum, flag or config key, validation rule.
    - Per step: the real RPC / endpoint, table op, queue or job it runs, and the error code or reason constant each refusal returns. Diagrams print these on their nodes.
    - Participants: user, frontend, backend services, databases, external systems.
    - Tables read and written, relations, and any external (read-through) tables.
    - Error mapping: cause → code → what the user sees.
    - Acceptance scenarios, edge cases and refusal rows, each with its story / AC id (or FR / decision id) and the exact user-facing message. They become the scenarios (step 3). Keep each acceptance scenario's Given / When / Then too: it becomes an acceptance criterion.
    - Channels: every way a user reaches each use case: a screen (`ui`), an MCP tool an AI agent calls (`mcp`), a REST / gRPC call made directly (`api`), a script or job (`job`).
    - **Roles and permissions**: each role the feature touches and the exact permission strings it holds or lacks, read from the repo guide (`AGENTS.md` / `CLAUDE.md`), the seed or the permission map (`VIEWER: things.read, not things.create`), plus any upstream rule (`legacy role X, screen Y read-only`). Count parent roles' grants too: roles with the same effective permissions for the feature form one role group, which `naphatwx-tools:generate-use-case` writes as `ROLE_GROUPS` and splits scenarios by. A role the spec names that no seed has goes under Open questions. None says → mark `TBD` and list it under Open questions. Scenarios name them.
    - **Examples**: real values a scenario can show — versions, counts, ids, names the dev seed creates (from the repo guide, the seed or the permission map; none says → `TBD`, listed under Open questions), a request and its answer. Each scenario carries one.
    - **Messages from the code**: when the code exists, copy each user-facing message verbatim from it (`file:line`), because the spec drifts. List every place the spec's text and the code's differ.
    - Control rules: which control is hidden and which is shown unavailable with a reason, as the spec says. No permission → whatever the real app does today (usually hidden). How the reason shows (tooltip or inline text), read from the component when it exists.
    - Blockers and open questions.
- No source → ask once with AskUserQuestion where the content is.
- Write the extract to `<output>/.parts/brief.md`: one heading per item above, use cases numbered `UC<n>` with a file slug `NN-<slug>`, names exactly as the source spells them, and the source file for each fact. Every sub-agent reads it instead of re-reading the spec.

### 2. Pick the mode and copy the template

- Mode: the `diagram-design:diagram-design` skill is available → diagram-design; otherwise manual. Pass it to every `naphatwx-tools:generate-diagram` run.
- Copy `${CLAUDE_SKILL_DIR}/assets/assets/` → `<output>/assets/` on every run (overwrite), so the page gets the plugin's newest styles and script.
- New plan → copy `${CLAUDE_SKILL_DIR}/assets/overview.html` → `<output>/overview.html`.
- A plan that already exists → rebuild its pages from the newest template, never edit the old page in place: the new `overview.js` may need markup the old page lacks. Read the old file first (rename it to `*.old.html`), copy the template to the same path, move the content over, then delete the old file.
    - `overview.html`: start from `${CLAUDE_SKILL_DIR}/assets/overview.html` again and move each section's content (between its `<!-- =====` comments), the rail links and the `<title>` over from the old page. Then re-run `scenarios-panels.js` and `acceptance-section.js` (step 4).
    - `api/contracts.html`: start from `${CLAUDE_SKILL_DIR}/assets/api/contracts.html` again and move only its `API` data over.
    - List the pages rebuilt in the reply.
- The API agent copies `${CLAUDE_SKILL_DIR}/assets/api/contracts.html` (step 3). The template's `flowchart/`, `sequence-diagram/`, `database/`, `mock/` and `use-cases.js` files exist only to preview it; don't copy them — `naphatwx-tools:generate-diagram`, `naphatwx-tools:generate-use-case` and `naphatwx-tools:generate-mock-ui` write the real ones.
- The template shows the same example use case twice: UC1 in manual mode (flowchart `<iframe>` + `render.js`), UC2 in diagram-design mode (`<iframe class="diagram-frame">`, files drawn by the diagram-design skill). Copy the block of the chosen mode as the use case block, then delete UC2 and its rail link from the output.
- diagram-design mode: remove the `render.js` `<script>` lines and `SeqDiagrams.renderAll()` from the output `overview.html`.

### 3. Fan out section agents

- Once the brief exists, the sections don't depend on each other. Build them in parallel.
- Start them all as `general-purpose` sub-agents with the Agent tool, in one message, so they run at once.

| Agent | Does | Writes |
|-------|------|--------|
| Use case (one per use case; over 6 → 2–3 each) | `naphatwx-tools:generate-diagram` flowchart and sequence for the use case, then the use case block (Use cases rules in step 4) | `flowchart/NN-<slug>.*`, `sequence-diagram/NN-<slug>.*`, `.parts/uc-NN.html` |
| Database | `naphatwx-tools:generate-diagram` er for every related table, then the section (Database rules in step 4) | `database/er-diagram.html` (or `er-<area>.html`), `.parts/database.html` |
| API | copies `${CLAUDE_SKILL_DIR}/assets/api/contracts.html` and fills its `API` data, then the section (API rules in step 4) | `api/contracts.html`, `.parts/api.html` |
| Use cases + scenarios | `naphatwx-tools:generate-use-case` with `<output>` and `.parts/brief.md`, use cases numbered as in the brief; reply with the counts and acceptance coverage from its `check.js` | `use-cases.js` (`USE_CASES`, `SCENARIOS`, `ACCEPTANCE`) |

- The main agent keeps the short sections: Overview, Scope, Errors, Open questions, and runs `scenarios-panels.js` and `acceptance-section.js` (step 4).
- Each sub-agent prompt gives:
    - The path `${CLAUDE_SKILL_DIR}/SKILL.md` and the rules to follow (in that file, read `${CLAUDE_SKILL_DIR}` as that file's folder), the path of `.parts/brief.md`, the mode and `<output>`.
    - For diagrams: run the `naphatwx-tools:generate-diagram` skill with the Skill tool, with the type, `.parts/brief.md` as source, the output path above, the mode, and "embedded in design-feature's `overview.html`" (manual sequence then skips its standalone viewer).
    - The exact files it may write. It must not edit `overview.html` or any other file.
    - The fragment format: the section's block copied from `${CLAUDE_SKILL_DIR}/assets/overview.html` (between its `<!-- =====` comments), filled in with the embed snippets `naphatwx-tools:generate-diagram` returned, ready to paste.
    - Its reply: the files written, plus every TBD and open question it found.
- Wait for every agent, then go to step 4.

### 4. Fill in `overview.html`

- Merge the sub-agent fragments from `.parts/` into their sections, add their open questions to Open questions, then delete `.parts/`.
- Replace the `<title>`, the rail brand (`.rail-mark` letter + name) and the kicker (spec name, ticket, status).
- Sections, in order, each a `<section class="slide" id="…">` with its number in `<span class="section-number">` (`02`–`08` in the `<h2>`, `01` at the start of the Overview kicker; use cases `UC<n>`). Always keep every section and its rail link. When a section has no content, replace its body with one sentence saying so (e.g. "This feature has no database changes.").
    1. **Overview**: the `<h1>`, a one-sentence `.lead` + a `<dl class="facts">` of 3–4 key facts (key decision, data impact, API impact, UI impact or eligibility/scale), each `<dd>` one short line; a fact about data or API ends with a link to its section.
    2. **Scope**: the `.scope` block, full width: `<h3 class="label">In scope</h3>` with its bullet list, then `<h3 class="label">Out of scope</h3>` with its bullet list below it. Each out-of-scope item ends with its reason in `<span class="aside">— why</span>`.
    3. **Acceptance criteria** (`id="acceptance"`): keep the template's `<h2>` and its two markers; leave the body to the script. Once `use-cases.js` exists, run `node ${CLAUDE_SKILL_DIR}/scripts/acceptance-section.js <output>`. Re-run it after `use-cases.js` changes; it is safe to re-run.
    4. **Use cases**: an `ol.use-case-index` with one row per use case (`UC<n>` + name, link to `#uc-NN`, user story and priority on the right, which `overview.js` folds into a `N refs` chip). Then one block per use case (copy the block between the `one block per use case` comments):
        - `<header class="use-case-head">`: `<h3>` with `<span class="section-number">UC<n></span>` + the use case name, then `<p class="references">` with its tags (user story, requirement ids joined by ` · `; no file names). `overview.js` turns the line into a `N refs` chip on the title line; a click shows the IDs, and Export PDF prints them all.
        - `<p class="use-case-line">`: the user's goal in one sentence, then `<span class="aside">Starts from <trigger>.</span>`.
        - The `.views` button row and four panels, ids `uc-NN-chart`, `uc-NN-seq`, `uc-NN-rules`, `uc-NN-sc` (buttons `…-tab`, linked by `aria-controls` / `aria-labelledby`):
            - Flowchart panel (`.panel.wide`): `<div class="flowchart">` + the embed `naphatwx-tools:generate-diagram` returned (`<iframe class="diagram-frame">`, no inline height: the iframe fits the height its file posts).
            - Sequence panel (`.panel.wide`): manual → `<div class="sequence" data-flow="NN-<slug>">` with the `.sequence-legend` line inside it; diagram-design → `<div class="sequence">` + the returned `<iframe class="diagram-frame">`, then the returned `<div class="sequence-steps">` right after the `.sequence` box, not inside it.
            - Rules panel (`.panel`, not wide): 3–5 bullets from the spec.
            - Scenarios button and panel (`.panel`, not wide, always last in the block): leave them out of the fragment. `node ${CLAUDE_SKILL_DIR}/scripts/scenarios-panels.js <output>`, run once the use case blocks are in, writes them from `use-cases.js`:
                - A `.table-wrap` table, one row per scenario with `id="sc-<id>"`: Scenario (its channel as a `.channel-tag` — ui, mcp, api or job — the title, its kind, a solid `.core-pill` "Core" (tooltip "Core: play first") when `core` is true, its story as a `N refs` chip (badge order: channel → title → kind → core → refs), the first expect line in `.aside`, then one muted `.aside.not-applicable` line per `na` reason) | with a mock, `Play ↗` → `mock/index.html#sc-<id>` (new tab) for a ui scenario in the mock, "not in the mock" for a ui one it skips, "No mock" for mcp / api / job. A use case with no scenario → one `.muted` line with its `none` sentence.
                - Re-run the script after `use-cases.js` changes.
                - With a mock, it also adds two `.side-link`s (new tab) to the Use cases `<h2>`: "Open the mock ↗" (`mock/index.html`) and "Free play ↗" (the mock's first screen with `?free=1`).
                - Under the Use cases `<h2>`: `#scenario-filter`, with no legend line (`overview.js` fills it from the synced filter block).
    5. **Database changes**: the ER diagram link, the facts, the changes, then the full schema hidden in a closed `<details class="more">` (copy the Database block).
        - **ER diagram ↗** link, inside the `<h2 id="database">` right after its text: `<a class="side-link" href="database/er-diagram.html" target="_blank" rel="noopener">`. Split by area → one link per page (`ER diagram · catalog ↗`). No related table → no page and no link.
        - **Facts** (`dl.facts`): `Migration`, `Changed` (each table + `new` / `altered`), `Left alone` (tables read but not changed, each with why). Name indexes and constraints here too.
        - **Changes** (always visible): the `+ add ~ change − drop` legend, then one `.table-card` card per table whose schema changes inside a `.tables` grid, each with `id="db-<table>"` for its rail sub-link:
            - `.table-card.add` + tag `new table` for a new table (all its columns, green card); `.table-card.change` + tag `altered` for an existing table (only the changed columns); `.table-card.drop` + tag `dropped table` for a dropped table (all its columns, red card, struck through).
            - Each column is a `.row` with `.column`, `.type`, `.key`. Changed rows: `.row.add` (`+ add`), `.row.change` (`~ type` / `~ null`) (show `old → new` in the type), `.row.drop` (`− drop`). Indexes and constraints count as changes: show them as a row on the column they cover (type `unique index`, `index`) and name them in the facts.
            - Each `.type` holds the type only (`integer[]`, `text not null`, `text not null → text null`): no notes, no ` · `, no SQL comments copied in. A column rule the reader needs goes in the facts, one line each.
            - `<p class="relation">` lines only for new or changed FKs (`table_a.id` `1 ── *` `table_b.table_a_id`).
            - No schema change → one sentence in place of the cards: "This feature has no schema change." Also say "no schema change" in the Overview data-impact fact.
        - **Full schema** (hidden, summary `Full schema` + `<span class="aside">every related table, all columns</span>`): every table the feature reads or writes, with all its columns.
            - Tags: `new table` / `altered` + `.table-card.change` (changed rows keep their marks), `read` for a table only read or only written to without a schema change, `external` + `.table-card.external` for a table another service owns.
            - `.relation` lines for every relation between the listed tables.
    6. **API changes**: the API contracts link, the facts, then one block per changed API (copy the API block).
        - Source: the proto / OpenAPI / GraphQL schema / DTO diff in the spec's contracts. "API" means one RPC, REST endpoint or GraphQL operation; "message" means its request or response body (REST: path and query params count as request fields).
        - **API contracts ↗** link, inside the `<h2 id="api">` right after its text: `<a class="side-link" href="api/contracts.html" target="_blank" rel="noopener">`. No related API → no page and no link.
        - **Facts** (`dl.facts`), leave out a fact with nothing to say:
            - `Summary`: count of new / changed APIs and the service.
            - `Files`: one file per line with its change count (`+4 APIs, +8 messages`) or `new file`.
            - `Compatibility`: breaking for existing clients or not (a removed or renamed field, a new required field, a changed type or status code). Protobuf: check it at the wire level.
            - `Unchanged`: existing messages that gain no field.
            - `Permissions`: new permissions, seeds, permission-map entries, snapshots to update.
            - Other notes (an API kept as-is, where it appears): one fact each.
        - **One block per changed API** (always visible): `<div class="api" id="api-<kebab-name>">`:
            - `<h3><code>ApiName</code> <span class="pill">new</span></h3>` (`<span class="pill quiet">` for `changed` / `behaviour`), then `<p class="references">` with the route (REST: method and path, GraphQL: `query` / `mutation`) and permission (`none · system caller` when it has none), joined by ` · `.
            - A `.tables` grid with two cards headed by the message name alone: the request message first, then the response message. New message → `.table-card.add` + tag `new message` (green card), every field with its number (protobuf only; other contracts have no numbers). Removed message → `.table-card.drop` + tag `removed message` (red card), every field it had. Existing message → `.table-card.change` + tag `altered`, only the changed fields: `+ N` add (`.row.add`), `~ N` change (`.row.change`, type `old → new`), `− N` remove (`.row.drop`). No field numbers → the mark alone: `+`, `~`, `−`. No field change → leave the cards out and end the refs line with `no field change`.
            - Each `.type` holds the type only, the same as on the contracts board: no notes or doc comments. A field's rule (one per call, at least one, order kept) goes in the `Behaviour` bullets below.
            - A rule change without a contract change → `behaviour` pill, no cards.
            - Any runtime rule change (with or without a contract change) → a closed `<details class="more">` under the cards, summary `Behaviour` + `<span class="aside">what changes at runtime</span>`, one bullet per rule (refusals with their code and message, guards, what is or is not stored). Not a plain paragraph.
        - **Shared types** (`<div class="api" id="api-shared-types">` + `<h3>Shared types</h3>`): new or changed enums and nested messages / types used by more than one API. Leave the block out when there are none.
        - Protobuf: when the contract leaves a field number open (`<16 / 26>`), show it as-is and flag it in Open questions.
        - **API contracts board** (`api/contracts.html`, copied from `${CLAUDE_SKILL_DIR}/assets/api/contracts.html`): every API the feature adds, changes or calls, one numbered block per method (`1. CreateThing` + its tag, then its route and permission), each with its request and response cards side by side. No frame around the pair, no lines between cards. Change only the `<title>`, the `<h1>` and the `API` data object; the page renders the rest.
            - One `apis` entry per API, in the order of the API blocks, then the ones only called: `id` (the `api-<kebab-name>` slug), `name`, `tag` (`new` / `changed` / `behaviour` / `called, unchanged`), `route`, `perm` (`none · system caller` when it has none), `ext: true` when another service owns it.
            - `req` and `res`: the message `name`, its `tag` (`new message` / `altered` / `removed message` / `unchanged`) and every field in contract order (protobuf: field-number order) as `[name, type, number, mark?]`; `number` is `""` when the contract has none. The type is the type only (`int32`, `optional string`, `repeated ThingResponse`): no notes, no ` · `, no doc comments copied in. Changed fields keep their marks (`add` / `change` / `drop`, number `+ N` / `~ N` / `− N`, or `+` / `~` / `−` without numbers, type `old → new`). No request or response message → leave it out (the board shows `no message`).
            - `types`: the shared enums and nested messages, the same shape. They form the last numbered block, `Shared types`.
    7. **Errors**: a table of cause → code → what the user sees. No new errors → one sentence saying so.
    8. **Open questions**: a `<p class="blocker-line"><strong class="blocker">Blocker:</strong> …</p>` per blocker (a tinted amber band with the label), then an `ol.questions` with one `<li><p>question</p><span class="who">Owner: …</span></li>` each (leave out `.who` when no owner is known). None → one sentence saying there are no open questions.
- Manual mode: add one `<script src="sequence-diagram/NN-<slug>.js">` per use case before the final `SeqDiagrams.renderAll()` line.
- Rewrite the rail to match, one `<li>` per section in page order, numbers matching each `.section-number`:
    - Use cases: one nested link per use case (`#uc-NN`, `UC<n>` + use case name).
    - Acceptance criteria: the section link alone (`#acceptance`), no nested items.
    - Database: one nested link per changed table card (`#db-<table>`, `5.N` + table name).
    - API: one nested link per changed API (`#api-<kebab-name>`, `6.N` + API name), plus `Shared types` when that block exists.
    - No nested items (no changes) → the section link alone, no nested `<ol>`.

### 5. Offer the mock

- Ask with AskUserQuestion whether to build the mock. Skip the question when the feature has no UI.
    - **Mock**: `<output>/mock/`, plain HTML that opens from disk, no app needed, with a free-play mode.
    - **No mock**.
- Mock → run the `naphatwx-tools:generate-mock-ui` skill with the Skill tool, with `<output>` as its plan folder. It reads `<output>/use-cases.js`, writes the mock with `mock/shared/scenario-play.js` (how to play each scenario) and re-runs `scripts/scenarios-panels.js`, which adds the Play links, "Open the mock ↗" and "Free play ↗".
- After it returns, re-run `node ${CLAUDE_SKILL_DIR}/scripts/scenarios-panels.js <output>` yourself if you changed any use case block since (it is safe to re-run), and keep its printed counts for step 7.
- No mock → nothing to do: each use case's Scenarios view already lists its scenarios, without Play links.

### 6. Verify

- Every `href="#…"` on the page (rail, nested ones included, use case index) matches an id; every `data-flow`, `<img src>` and `<iframe src>` points to a file that exists.
- Every use case has both a flowchart and a sequence diagram file; every view button has `aria-expanded="false"`, every `.panel` is `hidden` and every `details.more` is closed by default.
- Every flowchart decision, call, write and error node shows a real value from the brief (or `TBD`); no sequence note or `alt` says only `guards` / `checks`.
- Database "Full schema" lists every table in the sequence diagrams; the API contracts board lists every API in them.
- Every table in the Full schema appears on an ER diagram page, and every ER and API contracts link points to a page that exists.
- `.parts/` is deleted.
- Each use case keeps one name everywhere: rail, use case index, its `<h3>` and its `USE_CASES` title. Its Scenarios panel lists scenarios of that use case only.
- Run `node ${CLAUDE_SKILL_DIR}/../generate-use-case/scripts/check.js <output>/use-cases.js` and fix every error it reports (re-run the `naphatwx-tools:generate-use-case` skill for a missing scenario). Keep its acceptance coverage line for step 7.
- Run `node ${CLAUDE_SKILL_DIR}/scripts/acceptance-section.js <output>` again. Its printed coverage matches `check.js`; every gap it lists is either fixed or reported in step 7. Every `#sc-<id>` link in the section resolves to a Scenarios row.
- Mock built → run `node ${CLAUDE_SKILL_DIR}/../generate-mock-ui/scripts/check-scenarios.js <output>/mock` and fix every error it reports. Then check each use case's Scenarios count and Play links match `use-cases.js` (re-run `scenarios-panels.js` if not).
- Each `naphatwx-tools:generate-diagram` run did its own checks; re-run it for any diagram that fails below.
- Open `overview.html` in a headless browser when one is available, and press `Open all`, then check each diagram draws (no "Missing diagram file" text, no broken image or empty iframe), with `Zoom` switched on, the wheel zooms each diagram and its `↺` button resets it, its `⛶` button opens it in the lightbox and fits the whole diagram, and the console has no `[seq]` warnings. Open each ER diagram page too: every table and FK line draws. Open the API contracts board: every method block and card draws. Each page's `← Overview` link works.
- Grep the output for absolute local paths (`/Users/`, `/home/`, `C:\`) and remove them.

### 6b. Review the mock (always, when a mock exists)

- Run after step 6 passes, before step 8. Follow `${CLAUDE_SKILL_DIR}/../generate-mock-ui/references/mock-review.md`,
    then `node ${CLAUDE_SKILL_DIR}/scripts/scenarios-panels.js <output>` (and `acceptance-section.js` if `use-cases.js` changed) and re-run step 6.
- Don't run the reviewers again unless the fix agent reports a finding it could not apply.
- No mock → skip.

### 6c. Review the layout (always)

- Follow `${CLAUDE_SKILL_DIR}/references/layout-review.md`: one fresh `general-purpose` sub-agent per HTML file this run wrote, all in parallel. Each opens its file in a browser and fixes broken layout. It covers `overview.html`, every diagram, ER and API page, and the mock's pages.
- Run after step 6b, before step 8.

### 7. Confirm

- Output: `✅ Plan created at: {output}/overview.html`
- Say the diagram mode (diagram-design or manual).
- List the use cases (one line each), the ER diagram page(s), and whether the mock was built.
- Role groups, when `use-cases.js` has them: one line each from `check.js` (`FULL = ADMIN, OWNER (things.update, things.publish)`).
- Scenarios: the total, the count per use case and channel and how many are playable, copied from the script output, plus the path of `use-cases.js` (`naphatwx-tools:play-scenarios` and `naphatwx-tools:e2e-test` read it too).
- Acceptance criteria: the summary line from `acceptance-section.js` (`N criteria · M covered on every channel · K gaps`), then each gap as `US<n> · AC<m>: no <channel> scenario`, and each `n/a` channel with its reason, one line each.
- Spec vs code: each mismatch the script printed, one line each (`M1 FR-017 (fix the spec): …`). They need the user's decision. Say how many scenarios are from the spec only (`check.js` evidence line) when there are any.
- Mock review: both verdicts, findings by severity, how many were fixed, and each conflict with the side that won.
- The layout review: files reviewed, count per verdict, and each problem not fixed.
- Remind the user: each diagram is edited in its own file under `flowchart/`, `sequence-diagram/` or `database/`; the overview picks up the change on reload.

### 8. Publish as a claude.ai Artifact (only when asked)

Publish only after step 6c. Publish from a copy, never the plan folder itself.

Steps:

- `node ${CLAUDE_SKILL_DIR}/scripts/publish-copy.js <output> <copy-dir>`, with `<copy-dir>` outside the plan folder (your scratchpad, e.g. `<scratchpad>/<feature-slug>-artifact/`). It fixes the links for claude.ai and prints `file_path`, `root` and `files`.
- Publish with the Artifact tool: `file_path` = the printed `index.html`, `root` + `files` = the printed values (every file goes through `files`; `types.ts` is sent as `text/plain`). First publish also needs an `icon`.
- Republish → rebuild the copy at the **same** `<copy-dir>` and publish the same `file_path`, so the URL stays.
- No Artifact tool → stop after the copy and tell the user where it is.
