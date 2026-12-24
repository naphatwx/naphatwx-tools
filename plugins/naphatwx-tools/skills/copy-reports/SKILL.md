---
name: copy-reports
description: Copy report output (e2e-test runs, smoke-test results, deploy plans) from a git worktree into the ship-task task folder, so it survives when the worktree is deleted. The worktree copy is never deleted. Run by hand before removing a worktree.
disable-model-invocation: true
argument-hint: "[task number | task folder] [--dry-run] [extra report folder ...]"
---

# Copy Reports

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
