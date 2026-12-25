---
name: generate-changelog
description: Generate a short changelog from a GitLab merge request diff, as one copy-paste code block grouped by spec or area. Use when the user says "changelog for this MR" or "what changed in !123". Output only; it never edits the MR (naphatwx-tools:update-merge-request does).
allowed-tools: Skill, Bash, Read, Glob, Grep
---

# Changelog Writer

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

`$ARGUMENTS` is the MR to summarize (any form the `naphatwx-tools:get-mr-diffs` skill accepts), plus an optional `--tiny` or `--full` flag anywhere (step 4).

If `$ARGUMENTS` is empty, print usage and stop:

```text
Usage: /generate-changelog <mr-url | project!iid | iid> [--tiny|--full]
Examples:
  /generate-changelog https://gitlab.example.com/my-group/my-project/-/merge_requests/1307
  /generate-changelog my-group/my-project!1307 --tiny
  /generate-changelog 1307 --full
```

## Workflow

### 1. Parse input

Strip the flags from `$ARGUMENTS`; keep the MR reference.

### 2. Fetch the MR changes

Run `naphatwx-tools:get-mr-diffs` with the Skill tool, with the MR reference. The diff is the only source for the changelog.

### 3. Summarize

Group changes by spec or area, derived from the diff itself: changed file
paths (app/module folders) and spec folders (any folder that holds a spec, from
any tool) touched or referenced in the changed code. For each group write a short, plain-language line of what
changed — what a reader of the changelog cares about, not implementation
trivia.

Rules:
- Lead each area with a short label; append the spec in parentheses when the
  diff shows one: the leading id of its folder name if it has one, else the
  folder name, e.g. `(spec 101)`, `(specs 103, 107)` or `(spec login-flow)`.
- Plain everyday words, short lines. Cut filler.
- Never paste raw local paths, personal sandbox or environment names, or internal branch
  names.
- Do not invent changes the MR does not support.

### 4. Output

Print exactly **one** code block (language tag `text`) so the whole changelog
copies in one action. First line is a title: a short summary of the changes,
written from the diff, ending with `(MR !<iid>)`. Then the grouped bullets.

- `--tiny`: title line + one flat bullet per area.
- default: title line + one bullet per area, each with a brief detail.
- `--full`: title line + a header per area, each with sub-bullets.

Before the code block, add one short chat note saying which MR and its
state. Put nothing else inside the code block except the changelog itself — no
labels that would get copied by accident.

## Notes

- The user pasted the diff instead (MCP not authorized) → continue from step 3.
- One MR → one changelog.
