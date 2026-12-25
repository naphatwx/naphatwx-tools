# Task folder: where a skill writes its output

Used by `naphatwx-tools:review-code`, `deployment-plan`, `design-feature`, `generate-use-case`, `generate-mock-ui`, `play-scenarios`, `retro` and `copy-reports`. Each names its own subfolder and default place; this file only finds the task.

A task folder is `NNN-slug/` holding `plan.md` (`naphatwx-tools:ship-task`, in the device's tasks folder) or `status.md` (`naphatwx-tools:ship-task-with-speckit`, under `specs/`).

1. **Find it**, first match wins. `<script>` is `node "${CLAUDE_SKILL_DIR}/../ship-task/scripts/tasks-dir.mjs"`.
   - The input names a task folder path → `<script> --find <path>`.
   - The input names a task number (`043`) → `<script> --find 043`.
   - Neither → `<script> --find`: the current folder is inside a task folder.
   - It prints `<ship-task|speckit>\t<task folder>`. Exit 2 → several match: ask which one with AskUserQuestion. Exit 1 → not found; but `Cannot find module` means the script path is wrong: fix the path, or ask for the task folder when ship-task is not installed.
2. **Not found → ask** with AskUserQuestion: "Which task is this for?" Options: "No task" (the skill's default place) and "Task number" (the user types it). A number → step 1 with it; not found → say so and ask again.
   - Never guess the task from the branch, the worktree name or the MR.
   - Skip the question when the caller passed an output path, the input is a plan folder or spec folder the skill already handles, or the user already said there is no task.
3. **Write** into `<task folder>/<the skill's subfolder>`. A Spec Kit task folder ships with its branch: its files are committed with it.
