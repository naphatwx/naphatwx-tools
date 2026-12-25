---
name: update-merge-request
disable-model-invocation: true
description: Rewrite a GitLab merge request's title and description from its diff, then save them to the MR with no confirm step. Pass an MR URL or number; best when the MR text is stale or empty. To get a copy-paste changelog and leave the MR alone, use naphatwx-tools:generate-changelog.
argument-hint: <merge-request-url-or-iid>
---

# Update MR Title & Description

Target MR: `$ARGUMENTS`

Run this skill only when the user asked for it. Otherwise stop.

<!-- other-tools:start (synced from theme/other-tools.md, do not edit here) -->
**Not in Claude Code** (Codex, Antigravity CLI, Kiro)? Read this skill, and every file it points to, this way:

- `ARGUMENTS` placeholder not filled in → it is the text the user gave with this request, or empty when there is none.
- `CLAUDE_SKILL_DIR` placeholder not filled in → it is the folder that holds this `SKILL.md`. Put in its full path before you run a command or pass the path on.
- `<plugin>:<name>` is the `<name>` skill, and the Skill tool is your own way to run a skill. No such way → read `<name>/SKILL.md` in the folder next to this skill's folder and follow it. Not there → tell the user which skill to install, and stop if the step needs it.
- AskUserQuestion is your own tool for asking the user. None → ask in chat and wait for the answer.
- `Explore` is a read-only search sub-agent, `general-purpose` one that can use every tool. You can't start a sub-agent, or you are one → do its work yourself with the same prompt, one after the other, and say so in the reply. SendMessage can't reach a sub-agent → start a new one with the same brief.
- The sandbox blocks the network, a browser or a folder → ask the user to allow it. Never report the block as a result of the work.
<!-- other-tools:end -->

## Steps

1. **Get the MR data and diff** — run `naphatwx-tools:get-mr-diffs` with the Skill tool,
   with `$ARGUMENTS` as the MR reference.
   Note from its result: current title/description, Draft status, and the
   commits + changed files in `base_sha..head_sha`.

2. **Read the driving spec/context.** If commits or changed files point to a spec
   folder (from any spec tool), read its spec to understand the feature, phase, and scope. Otherwise infer
   intent from the commits and diff.

3. **Write the output**:
   - **Title**: conventional-commit style, one line, states the change and its
     scope/phase. Drop the `Draft:` prefix from the suggested title, but tell the
     user the MR is still a Draft if it is.
   - **Description** (Markdown, sections as relevant):
     - `## What` — one short paragraph.
     - `## Why` — the motivation.
     - `## Changes` — grouped bullets by app/area, name key new/changed files.
     - `## Scope` — In vs Out (call out phases or follow-up slices).
     - `## Testing` — tests added/how it was verified.
     - Link the spec folder if there is one.
   - If the branch has later commits not in the MR head, mention that they are
     not yet part of the MR.

4. **Present** the title and description as two code blocks, each under a bold label:

   ````markdown
   **Title**

   ```text
   feat(scope): <title>
   ```

   **Description**

   ```markdown
   ## What

   ...
   ```
   ````

   - Put the raw Markdown source in the description block — do not render it.
   - Place each label and block at top level, never inside a list item.
   - If the description itself contains a ``` fence, open and close the
     description block with a longer fence (````).

5. **Apply to the MR** via the gitlab MCP tool `update_merge_request`
   (project_id + merge_request_iid + `title` + `description`) — no confirmation
   needed.
   - If the tool call fails or the tool is unavailable, say why it was not applied
     so the user can paste the text manually.

6. **Report** whether the MR was updated and give the MR URL.

## Rules

- No absolute local paths, personal dev-sandbox names, or vendor lock-in names in
  the title/description (they are shared with other devs). Use repo-relative paths.
- Keep it factual — describe only what the diff shows; do not invent features.
