---
name: generate-diagram
description: Draw one flowchart, sequence diagram or ER diagram as a local file, from a spec, brief, migrations or a database. Use when the user says "flowchart of the login flow" or "ER diagram of these tables". One diagram only; a full feature plan is naphatwx-tools:design-feature.
argument-hint: <flowchart | sequence | er> <source> [output-path] [mode=diagram-design|manual]
---

# Diagram Generator

| Type | Shows | diagram-design mode | Manual mode |
|------|-------|---------------------|-------------|
| `flowchart` | A flow's logic: steps, yes / no decisions, loops, end states | `NN-<slug>.html` (its Flowchart type) | `NN-<slug>.html` from `${CLAUDE_SKILL_DIR}/assets/flowchart/` |
| `sequence` | Who calls whom, in what order, what comes back, which writes leave the service | `NN-<slug>.html` (its Sequence type) | `NN-<slug>.js` + `render.js` from `${CLAUDE_SKILL_DIR}/assets/sequence-diagram/` |
| `er` | Tables, columns, types, keys and foreign keys, with what changes | `er-diagram.html` (its Database Schema type) | `er-diagram.html` from `${CLAUDE_SKILL_DIR}/assets/er/` |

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

**Expected format:** `<flowchart | sequence | er> <source> [output-path] [mode=diagram-design|manual]`

- **Type**: missing → infer it from the request ("ER", "schema", "tables" → `er`; "who calls", "services" → `sequence`; "logic", "steps", "decisions" → `flowchart`). Still unclear → ask once with AskUserQuestion.
- **Source**: a brief (such as `.parts/brief.md` from `naphatwx-tools:design-feature`), a spec folder or file, or a plain description. For `er` also: migration files, DDL, ORM models, or a live database read with read-only schema queries through a connected database tool.
- **Output path**: a file or a folder. Missing → `diagrams/` at the project root. Name files `NN-<slug>` in reading order (`01-login.html`); an ER page is `er-diagram.html`.
- **Mode**: a caller that draws several diagrams passes it so they all match. Missing → pick it in step 2.

## Hard Rules

1. Every name in a diagram (RPC, endpoint, table, column, job, screen) comes from the source. Unknown → write `TBD`. Never invent one.
2. Write only the output files. Never edit the caller's page (for example the `overview.html` of `naphatwx-tools:design-feature`); give it the embed snippet instead.
3. Budgets: at most 12 nodes per flowchart and 7 participants per sequence diagram; more → split into several diagrams and say so. In diagram-design mode its own, tighter budgets win.
4. Dark only, in the shared theme: no light palette, theme toggle or second palette, in either mode.
    - Manual mode: every template's `<style>` holds the synced theme block (`theme:tokens` and `theme:base` markers). Keep it as-is and style only with its tokens (`var(--surface)`, `var(--accent)`, `var(--mono)`…).
    - **Every diagram file has one Export PDF button**, the same everywhere: the `.float-bar` at the bottom right, made by `addExportPdf()` from the synced `theme:pdf` / `theme:pdf-js` blocks.
        - Manual templates (flowchart, sequence viewer, ER) already have it: keep the `theme:` blocks and the `addExportPdf(...)` call.
        - The text size picker sits in the same bar (`theme:font-size` blocks, `addFontSize(...)`). Keep it. Embedded, a diagram hides it and follows the host page's size.
        - diagram-design files get it from the page kit, `${CLAUDE_SKILL_DIR}/assets/embed.html` (step 3). Never copy or restyle the button.
    - diagram-design mode: use the minimal dark template (diagram-design's `assets/template-dark.html` and `example-<type>-dark.html`) and skip its first-run style-guide question (the answer is always "proceed with the default"). Brief it so its output matches manual mode:
        - Colors: only the theme's values, the hexes in the `theme:tokens` block of `${CLAUDE_SKILL_DIR}/assets/er/er-diagram.html`. Map its defaults: paper `#2d3142` → `#18191d`; `#393e53` → `#1f2025`; `#41465b` → `#5c6069`; ink `#f5f5f5` → `#e2e3e7`; muted `#bfc0c0` → `#c6c8cf`; tags `#8e98ac` → `#a3a6b0`; accent `#f08a59` → `#8ab0ff`; blue `#274a73` → `#1b2232`; amber → `#f0c26b`; red `#ab5258` → `#f28b8d`; connectors `#6b6e78`.
        - Type: main labels 14px (`font-size` 14 in viewBox units); secondary lines (detail, exit label, note, sub, type) 12px. Shapes keep the size that fits 14px. Hosts draw the SVG at 1:1, never scaled, so keep the viewBox at most about 1000 wide (wider scrolls sideways). Sentence case labels (`Yes`, `Retry`, `1 · Load`): no all-caps or letter-spaced tags. No dot-grid or patterned background.
        - Fonts: the OS font, never a web font. Delete the Google Fonts `<link>` (and any `preconnect`) and swap the font stacks: Geist and Instrument Serif → `-apple-system, "Segoe UI", system-ui, sans-serif`; Geist Mono → `ui-monospace, "SF Mono", Menlo, Consolas, monospace` (single quotes inside SVG `font-family="…"` attributes).
5. Manual-mode files load nothing from the network: no external scripts, styles or fonts.
6. A diagram file never holds a step details list. The caller's page shows it (see the sequence reference).
7. **No filler text.** Add only the parts this skill lists. No intro line, subtitle, legend or note that repeats a heading or explains what the page shows. No extra section or example block the user did not ask for.

## Workflow

### 1. Read the source

- Read only what this diagram needs; a brief from a caller replaces the spec.
- Unclear names or branches → mark them `TBD` and list them in the reply.

### 2. Pick the mode

- Mode given → use it.
- Otherwise check whether the `diagram-design:diagram-design` skill is listed in your skills.
    - Available → **diagram-design mode**: load that skill and ask it for the type named in the table above.
    - Not available → **manual mode**: use this skill's templates.

### 3. Draw

- The output file already exists (a redraw) → start from the newest template again (manual mode) or replace the old page kit (from `<!-- Diagram page kit` to `</body>`) with the newest `${CLAUDE_SKILL_DIR}/assets/embed.html` (diagram-design mode), and move only the diagram's data over (the flow `.js`, the `ER` object, the SVG). Never edit the old file in place. This keeps an old page from holding an old design: its theme blocks and page code come from the plugin's newest template every time.
- Read the reference for the type and follow it: `${CLAUDE_SKILL_DIR}/references/flowchart.md`, `sequence.md` or `er.md`. Its `assets/...` paths are under `${CLAUDE_SKILL_DIR}`.
- **Labels center on their line** (every type, both modes). Each message, edge and relation label is one group; the page script fits it at render time (after fonts load), so never size a box from a character count:

```html
<g class="edge-label" data-cx="616">            <!-- data-cx: the midpoint of the line it labels -->
  <rect class="edge-label-background" y="281" height="18" rx="3"/>   <!-- x and width: set by the script -->
  <text x="616" y="295" text-anchor="middle">SELECT schema.thing</text>
  <g class="edge-label-number"><circle cx="0" cy="290" r="11"/><text x="0" y="295" text-anchor="middle">5</text></g>
</g>
```

- `data-cx` per type: a message arrow → `(x1 + x2) / 2`; a self-call loop → the middle of the loop's horizontal span; a flowchart edge → the middle of the segment it labels (above a level segment, on a vertical one, the box hiding the line behind it); an ER relationship → the middle of its line or level stub.
- Lay out room for the widest label and its badge (about 8.6px per 14px mono character, on the wide side); the script only fits the box and moves the badge.
- diagram-design mode, every type: paste `${CLAUDE_SKILL_DIR}/assets/embed.html` (the page kit) just before `</body>` of every saved `.html`, unchanged. It adds the Export PDF button and label fitting, and keeps the contract with a host page that embeds the file in an `<iframe class="diagram-frame">` (the `overview.html` of `naphatwx-tools:design-feature`):
    - Heading: embedded, it adds class `embedded` to `<html>`, which hides the file's own `.eyebrow` and `<h1>` (the host already titles it). Keep the diagram-design title in those two elements.

### 4. Verify

- Run the checks at the end of the type's reference.
    - diagram-design's `self_check.py` flags the page kit's `<script>` (no `data-motion-root` / `data-diagram-controls`). That is expected; ignore those two findings only.
- Open each file in a headless browser when one is available: it draws, labels are not clipped, and the console has no `[seq]` or `[er]` warnings.
    - Each label's text is centered on its line, its box fits the text, and its step badge sits left of the box.
- Grep the output for absolute local paths (`/Users/`, `/home/`, `C:\`) and remove them.

### 4b. Review the layout (always)

- Follow `${CLAUDE_SKILL_DIR}/references/layout-review.md`: one fresh `general-purpose` sub-agent per HTML file this run wrote, all in parallel. Each opens its file in a browser and fixes broken layout.
- Run by the `naphatwx-tools:design-feature` skill → skip it here; it reviews every file as its step 6c.

### 5. Reply

- The mode used and each file written.
- The layout review: files reviewed, count per verdict, and each problem not fixed.
- The embed snippet for each file (a caller pastes it as-is):

| Type · mode | Embed |
|-------------|-------|
| `flowchart` · either | `<iframe class="diagram-frame" src="<dir>/NN-<slug>.html" title="…" loading="lazy"></iframe>` (no inline height) |
| `sequence` · diagram-design | `<iframe class="diagram-frame" src="<dir>/NN-<slug>.html" title="…" loading="lazy"></iframe>`, plus its `<div class="sequence-steps">` fragment (see the sequence reference) |
| `sequence` · manual | `<div class="sequence" data-flow="NN-<slug>">` with the `.sequence-legend` line inside it (it stays under the drawing), plus `<script src="<dir>/render.js">` once, `<script src="<dir>/NN-<slug>.js">` per flow, then `SeqDiagrams.renderAll()` |
| `er` · either | `<a href="<dir>/er-diagram.html" target="_blank" rel="noopener">Open ER diagram ↗</a>` (one link per page when split) |

- Every `TBD` and open question found.
