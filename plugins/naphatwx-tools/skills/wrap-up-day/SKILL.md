---
name: wrap-up-day
description: Wrap up one day of work into ~/logs/<d>-<month>-<yyyy>.md (e.g. 4-december-2026), grouped by workspace, from that day's Claude Code sessions and git commits. Use when the user says "wrap up my day", "what did I do today" or "daily log for yesterday". Weekly achievement items are naphatwx-tools:summarize-weekly-work; one feature's retro is naphatwx-tools:retro.
argument-hint: "[date: today | yesterday | 2 december]"
allowed-tools: Bash(node:*), Bash(git log:*), Bash(git status:*)
---

# Wrap Up Day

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

- Every fact comes from the script output. No data → leave it out, never guess.
- Write only `~/logs/<file>.md`. Never edit a repo, commit or push.
- Times in the user's local time zone.
- Plain, short words. No filler, no intro line, no section the user did not ask for.
- Never write secrets: API keys, tokens or passwords that appear in prompts.

## 1. Pick the day

- Default: today. Resolve "yesterday", "2 december", "last friday" against today's date.
- File name: day without leading zero, month name in lowercase English, 4-digit year: `~/logs/4-december-2026.md`.
- File exists → read it and rewrite it whole with the new data. Keep any section headed `## Notes` as it is (the user's own text).

## 2. Collect

```bash
node "${CLAUDE_SKILL_DIR}/scripts/day.mjs" --date <YYYY-MM-DD> [--repo "<path>" ...]
```

- The script knows only Claude Code sessions, and finds repos through them. Not in Claude Code, or `sessionCount` is 0 → run it with `--repo` for the current repo (when there is one) and each repo the user names, so their commits still count. Never outside a repo.

It prints JSON:
- `activeMin`: working minutes of the day, parallel sessions counted once. A wait over 15 min before a prompt is a break.
- `workspaces`: one per main repo (worktrees fold into their repo), or per folder when not a repo. Each has `activeMin`, `commits` (the user's own, all branches: `time`, `hash`, `refs`, `subject`, `stat`) and `sessions`.
- Each session: `cwd`, `branches`, `start`, `end`, `activeMin`, `prompts` (`t`, `text`, `min` spent on it), `skills`, `toolErrors`, `interrupts`, `uncommitted` (files not committed in that checkout now; only when the day is today, because git does not keep it for a past day). A `--repo` workspace with no sessions has `uncommitted` itself.

Output is large → save it to a new file with a unique name in a temp folder (e.g. `day-<date>-<random>.json`, never a shared name: another session may be writing at the same time) and read it in parts.

No sessions with prompts and no commits → the file has only the date heading and the totals line, and the reply says no Claude Code session or commit was found for the day, and which repos were checked. Invent nothing.

## 3. Read it

Per workspace:
- Group the prompts and commits into **tasks** (a ticket, feature or question), not into sessions. A task can span sessions and checkouts.
- Split each task into **blocks**: a run of prompts about one step. Start a new block when the step changes or a prompt follows a break (a gap longer than the last prompt's `min`).
  - Block time: the first prompt's `t` to the last prompt's `t` + its `min`.
  - Block length: the sum of its prompts' `min`.
  - Put each commit in the block whose time holds it.
- Task time: the sum of its blocks.
- A task is **done** when a commit, a merge or the prompts show it finished. Otherwise it is **open**: say what is left, from the last prompts.
- Drop noise: `hello`, test prompts, one-word replies (`go`, `a`, `ok`), sessions with no prompts and no commits. A one-word reply still counts toward its block's time.
- Leave out a workspace with nothing left after the noise is dropped.

## 4. Write the file

```markdown
# <Weekday> <d> <Month> <yyyy>

<total active time> active · <n> workspaces · <n> commits

| Task | Workspace | Time |
|---|---|---|
| <task> | <workspace> | <task time> |

## <workspace> — <active time>

### <task> (<branch>) — <done | open> · <task time>

- `HH:MM–HH:MM` (<length>) <what was done in this block>
  - <detail: a decision, a finding, a fix, why>
  - Commit `<hash>` <subject>
- ...
- Left: <what is left, when open>

<n> files not committed in <checkout folder name>.
```

- A workspace with commits but no prompts → its time is unknown: write `n/a` for it, and one line per commit (time, hash, subject) instead of blocks.
- Workspaces in the order of the script (most time first). The home folder is `~ (home)`.
- Tasks table: most time first. Times as `2h 15m` or `25m`.
- Blocks in time order. One short line each, no paragraphs. Add sub-items only for real details: decisions made, what was found, what was fixed and why. At most 3 per block.
- A block over 60m with one prompt is a long Claude run: say so (`long run`).
- Leave out the last line when nothing is uncommitted, and for a past day. Never run `git status` to fill it in.
- Past tense for done work. Name the ticket id when the prompts or commits have one.

## 5. Reply

- The file path.
- The day in 3 to 5 lines: where the time went, what got done, what is still open.
- Not in Claude Code → one line: the times cover Claude Code sessions only, not work done in this tool.
