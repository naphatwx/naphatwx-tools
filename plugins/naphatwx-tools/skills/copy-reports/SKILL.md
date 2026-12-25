---
name: copy-reports
description: Copy report output (e2e-test runs, smoke-test results, deploy plans) from a git worktree into the ship-task task folder, so it survives when the worktree is deleted. The worktree copy is never deleted. Run by hand before removing a worktree.
disable-model-invocation: true
argument-hint: "[task number | task folder] [--dry-run] [extra report folder ...]"
---

# Copy Reports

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

## User Input

```text
$ARGUMENTS
```

## Rules

- Run only from inside a git worktree. In the main checkout the script exits 2; say so and stop.
- Use the script. Never copy, move or delete report files by hand.

## Steps

1. Find the task folder as `${CLAUDE_SKILL_DIR}/../ship-task/references/task-folder.md` says. "No task" → say nothing was copied and stop.
2. Run `bash "${CLAUDE_SKILL_DIR}/scripts/copy-reports.sh" "<task folder>" [--dry-run] [extra report folder ...]` from the worktree root, with the flag and extra folders from the input. Reports go to `<task folder>/reports/<repo>/`, at the same path they have in the repo.
3. Show the user the script's output as is: one line per entry, then the totals. Point out:
   - every `replace` and `keep` line: a replace overwrites the task folder's older report for that spec.
   - every `left` line and the `WARNING` line: those files are lost when the worktree is deleted.
4. A `FAILED copy check` line → tell the user which entry failed, and that its worktree copy is unchanged.
