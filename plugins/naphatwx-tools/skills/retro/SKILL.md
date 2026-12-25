---
name: retro
description: Personal retro for one finished feature, made for naphatwx-tools:ship-task and naphatwx-tools:ship-task-with-speckit tasks. Reads the task folder, the git log and past Claude Code sessions, measures the time in each ship-task phase (Plan, Code, Checkpoint, Review, Tests, Docs, Pre-merge), shows which took longest and your working stats (lead time, focus, back steps, rework, batch size, AI back-and-forth), compares them with your past retros and gives 3 things to improve, as an HTML page. Use when the user says "retro 043", "retro this feature", "how did I do on this branch" or "my working stats". Weekly achievement items are naphatwx-tools:summarize-weekly-work.
argument-hint: "[task number | branch | date range] [--repo <path>]"
allowed-tools: Bash(git log:*), Bash(git branch:*), Bash(git rev-parse:*), Bash(git symbolic-ref:*), Bash(git merge-base:*), Bash(git worktree list:*), Bash(node:*)
---

# Retro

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

## Rules

- Measure only. Never edit code, commit or push. Write only the retro page (step 7) and `~/.claude/naphatwx-retro/history.jsonl`.
- Every number comes from git, the task folder or the session script. No data → write `n/a`, never guess.
- These stats are for the user to improve, not a score. Compare with the user's own past retros, never with other people.
- Times in the user's local time zone.

## 1. Pick the feature

Phases are always the ship-task phases: `Plan`, `Code`, `Checkpoint`, `Review`, `Tests`, `Docs`, `Pre-merge`.

- **Task mode** (the usual case): a task number (`043`), a `tasks/NNN-slug/` or `specs/NNN-slug/` folder, or nothing while the current branch matches a task's `Branch:` line.
  - Find the folder: ship-task → the folder `node "${CLAUDE_SKILL_DIR}/../ship-task/scripts/tasks-dir.mjs" "$(git rev-parse --show-toplevel)"` prints (skip it when it fails), then `tasks/` of this repo and its worktrees (`git worktree list`); ship-task-with-speckit → `specs/` of this repo and its worktrees. Its status file is `plan.md` for ship-task, `status.md` in `specs/`.
  - Read only lines 1–3 of its status file (title, `Phase`, `Apps`, `Target`, `Branch` per repo) and its `log.md` (dated history, for time sinks and gate fails).
  - Repos: every checkout of the task (main checkout + the worktree for each branch in `Branch:`).
  - Not at `Phase: done` → say so in one line and go on; the retro covers up to now.
- **Branch mode**: a branch name, no task folder. Base branch: the user's guide (`CLAUDE.md` / `AGENTS.md`) table for this repo, else `git symbolic-ref --short refs/remotes/origin/HEAD`.
- **Range mode**: a date range in the message (for a merged, deleted branch).
- None fits → ask for a task number, branch or date range.

## 2. Collect

Run both in parallel.

Sessions:

```bash
# task mode: the window and the phase minutes come from the status-line edits
node "${CLAUDE_SKILL_DIR}/scripts/sessions.mjs" --repo <checkout> [--repo <worktree> ...] --task <NNN-slug>
# branch / range mode
node "${CLAUDE_SKILL_DIR}/scripts/sessions.mjs" --repo <repo> --since <ISO> [--until <ISO>] [--branch <branch>]
```

It prints:
- `since`, `until`: the window. Task mode: from the session that started the task to the `Phase: done` write (or now).
- `marks`: every ship-task status-line write (`1`, `2`, `checkpoint`, `3` … `done`) with its time.
- `activeMin`, `phaseMin`, `days`, `deepBlocks`, `longestBlockMin`: from all sessions merged, so parallel sessions count each minute once. A minute belongs to the phase in the status line at that moment (task mode).
- `sessions`: each with `activeMin`, `phaseMin`, prompts (minutes and `phase` on each), skills, tool counts, `toolErrors`, `interrupts`. A wait over 15 min before your prompt is a break; sub-agent runs up to 60 min count as work.
- `elsewhere`: minutes in other folders, or in sessions of the same checkout that never name the task, inside the window.

Task mode notes:
- Do not pass `--branch`: the branch is often cut after Plan, and planning runs on whatever branch was checked out.
- A session counts when a prompt or a tool call names the task slug. Read the last prompts: if the session moved on to other work before `Phase: done`, rerun with `--until` at the first prompt of that work.
- A phase with no status-line write (an older task skipped `Phase: 3` or `4`): split its minutes by the prompts that started it ("do phase 4", "continue") and say so in the reply.

**Git-only mode**: the script fails with `no status-line edits found`, or `sessions` is empty. It reads Claude Code sessions only, so work done in another AI tool leaves none.
- Go on with git and `log.md`, and say in the reply that there is no session data.
- Lead time: from the first dated `log.md` line or commit to the last one. Back steps and checkpoint rounds: only those `log.md` names.
- Active time, flow, phase minutes, deep blocks, context switches, prompts, corrections and tool errors → `n/a`. Never `0`.
- Page data: leave out `phases`, `days` and `blocks`, and set `headline` to the lead time only. `sinks` and `issues`: only what `log.md` shows, with no minutes.
- Some sessions, but part of the work was done in another tool → use them, and say that the times are too low.

Git, per repo of the task (task and branch mode `<base>..<branch>`; range mode `--since/--until --author="$(git config user.email)"`):

```bash
git -C <repo> log <range> --no-merges --reverse --date=iso-strict --pretty='@@%h|%ad|%s' --numstat
```

Optional: if a GitLab MCP is reachable and an MR exists for the branch, read its created and merged times for review wait. Skip silently if not.

## 3. Phase minutes

- Task mode: use `phaseMin` as is. Do not relabel.
- Branch and range mode: label every prompt with one ship-task phase from its text, skills and tools, then sum its `min`:

| Phase | Signs |
|---|---|
| Plan | spec, design, questions, `grilling`, `design-feature`, `generate-use-case`, plan mode |
| Code | write or change code |
| Checkpoint | the user tries it by hand, asks for changes, `play-scenarios` |
| Review | `review-code`, review comments, `update-merge-request` |
| Tests | write or run tests, `e2e-test` |
| Docs | docs, user guide, `write-user-guide` |
| Pre-merge | merge the target in, gate, `create-merge-request`, CI, `check-job` |

## 4. Compute

| Stat | How | Better when |
|---|---|---|
| Lead time | `since` → `until` | shorter |
| Active time | sum of `activeMin` | — |
| Flow ratio | active time ÷ lead time (working hours only, 8 h/day) | higher: less waiting |
| Longest phase | phase with most minutes, plus its % | Plan and Tests not near 0 |
| Back steps | task mode: `marks` that go to an earlier phase (e.g. `checkpoint` → `2`, or back to `1`), listed | fewer |
| Checkpoint rounds | task mode: times the task entered `checkpoint` | fewer |
| Deep blocks | sessions with ≥ 45 active min | more |
| Context switches | minutes and folder count in `elsewhere` | fewer |
| Batch size | commits, median lines changed per commit | small commits (< 200 lines) |
| Rework | `fix`/`revert`/`fixup` commits ÷ all; files changed in ≥ 3 commits | lower |
| AI back-and-forth | prompts per commit, interrupts, prompts that correct Claude ("no", "wrong", "not this") | fewer corrections |
| Tool errors | `toolErrors` ÷ all tool calls | lower |
| Review wait | MR created → merged (if read) | shorter |

Time blocks: split each phase's prompts into blocks, a run of prompts about one step. A new block starts when the step changes or after a break (a gap longer than the last prompt's `min`).
- Block time: the first prompt's `t` to the last prompt's `t` + its `min`. Block length: the sum of its prompts' `min`.
- Put each commit in the block whose time holds it.
- One short line on what was done; up to 3 details: decisions, findings, fixes. A block over 60 min with one prompt is a long Claude run: say so.

Time sinks: the 3 prompts or loops with the most minutes. For each, say what you did and why it took long, from the prompts around it, `log.md` lines of the same day and tool errors.

Working issues: patterns that cost time across the feature, most minutes first, at most 5. Look for:
- a requirement that changed during a run (a "stop", then a new ask),
- corrections to Claude ("no", "wrong", "not this") and repeated "try again",
- local setup or env trouble (start, reset, reseed, missing keys),
- waiting: CI, a review, a long run,
- context switches to other folders (`elsewhere`).
Each with its count, minutes lost, why it happened and 1–2 examples (`<date> <time> <what>`).

## 5. Ask one question

Ask with AskUserQuestion: "How did this feature feel?" options `Great`, `OK`, `Hard`, `Drained`. This is the well-being part of the SPACE model; numbers alone miss it.

## 6. Compare with past retros

History file: `~/.claude/naphatwx-retro/history.jsonl`, one JSON line per retro:
`{"date","repo","task","branch","leadH","activeH","phases":{"Plan":min,...},"flow","backSteps","checkpointRounds","deep","switchMin","commits","medianLines","rework","promptsPerCommit","corrections","feel"}`.

Read the last 5 lines (if the file exists), then append this retro (create the folder if missing). A retro of the same task replaces its old line. Fewer than 2 past retros → leave `avg` and `trend` out.

## 7. Write the HTML page

1. Copy `${CLAUDE_SKILL_DIR}/assets/retro-template.html` to:
   - Task mode: `<task folder>/retro/retro.html`, the folder found in step 1 (ship-task: `tasks/NNN-slug/`; ship-task-with-speckit: `specs/NNN-slug/`). A rerun replaces it.
   - Branch and range mode: `~/.claude/naphatwx-retro/<YYYY-MM-DD>-<repo>-<branch slug>.html`.
2. Replace `/*__RETRO_DATA__*/null` with the JSON below (escape `<` as `<`). Never edit anything else in the page.
3. Open it: `open <file>`.

```json
{
  "id": "<repo>-<task folder or branch slug>",
  "title": "Schedule import",
  "task": "009-schedule-import",
  "repo": "my-app", "branch": "feat/schedule-import", "base": "main",
  "from": "2026-11-25", "to": "2026-12-01",
  "feel": "Great | OK | Hard | Drained",
  "headline": { "lead": "6.1 d", "active": "41.8 h", "flow": "61%" },
  "phases": { "Plan": 766, "Code": 60, "Checkpoint": 1285, "Review": 372, "Tests": 5, "Docs": 21, "Pre-merge": 2 },
  "days": [{ "date": "Tue 25", "phases": { "Plan": 180 } }],
  "stats": [{ "name": "Back steps", "value": "2", "avg": "1", "trend": "worse", "note": "checkpoint → Plan on Dec 1" }],
  "blocks": [{ "phase": "Checkpoint", "date": "Fri 28", "from": "09:00", "to": "10:14", "min": 74, "text": "Import failed on time zones", "details": ["Three rounds of \"still wrong\" before the UTC fix"], "commits": ["5cbe0ce store run times in UTC"] }],
  "sinks": [{ "min": 74, "phase": "Checkpoint", "text": "Import failed on time zones; three rounds of \"still wrong\"", "why": "The plan had no time-zone cases" }],
  "issues": [{ "text": "Requirement changed during a long run", "count": 3, "min": 95, "why": "New asks came after Claude had started", "examples": ["Fri 28 11:57 design run stopped at 13:40 for a new rule"] }],
  "tries": [{ "text": "Write the time-zone cases into the plan's acceptance criteria.", "why": "Checkpoint was 51% with 2 back steps." }]
}
```

- `task`: task mode only. `phases`, `days[].phases`, `blocks[].min`, `sinks[].min`, `issues[].min`: minutes. Phase names exactly as in step 1; leave out a phase with 0.
- `stats`: one row per stat in step 4, in that order; skip the task-mode rows in other modes. `avg` and `trend` (`better`, `worse`, `same`) only with 2+ past retros. `note` only where the stat name is not clear alone.
- `blocks`: every time block, in time order. Each phase bar opens its blocks. `details` and `commits` only when there are some.
- `sinks`: the top 3 time sinks. `text`: what you did, one line. `why`: why it took long, one line.
- `issues`: the working issues. `count` and `examples` only when known.
- `tries`: 3 things to try next feature. Each tied to a number on the page (in `why`), concrete, doable in one ship-task run (e.g. a plan step, a checkpoint habit).
- No filler text: no intro line, subtitle, legend or note that repeats a heading or explains what the page shows, and no field the user did not ask for.

## 8. Review the layout

Follow `${CLAUDE_SKILL_DIR}/references/layout-review.md` for the HTML file this run wrote: one fresh `general-purpose` sub-agent.

## 9. Reply

Chat, short:

1. One line: feature, lead time, active time, longest phase.
2. The 3 things to try.
3. The full path of the HTML file.
