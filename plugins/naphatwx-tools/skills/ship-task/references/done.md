# Done: clean this device after the merge

Used by `naphatwx-tools:ship-task` and `naphatwx-tools:ship-task-with-speckit`. Removes what one merged task left on this device. No other phase file is needed.

- `<status file>`: `plan.md` (ship-task) or `status.md` (ship-task-with-speckit).
- `<root>`: the parent folder of the current repo's main checkout, where the task's worktrees are.
- `<task folder>`, ship-task-with-speckit: the copy in the worktree, not the merged one in the main checkout. The worktree is gone (a second run) → the merged one.

`Phase: done` in the status file only means the gate passed. This step needs the MR itself to be merged, so "done" said earlier, like at the checkpoint, ends at the check below and removes nothing.

## 1. Collect

- **Repos and branches**: line 3 of the `<status file>`. `main` is the first entry of `git worktree list` in that repo. A worktree path there can be relative or missing (an older task): find the branch in `git worktree list`; not listed → use `<root>/<repo>-<NNN>-<slug>`. A repo with two branches is two entries.
- **MR**, per branch, from GitLab, never from memory or the task files: `get_merge_request` for each MR on the `Links:` line or in `## Status`, else `list_merge_requests` by `source_branch`. Pick the server the way the `naphatwx-tools:create-merge-request` skill does. No GitLab MCP → stop and say so.
  - `merged` = `diff_refs.head_sha` (or `sha`) of the newest merged MR of that branch, from `get_merge_request`: the list call can leave it out. It is the last commit of the source branch, not the merge or squash commit.
  - No merged MR, or another MR of that branch still open → `merged: null`.
- **Workspace file**: the path in `## Status`, else `<root>/<NNN>-<slug>.code-workspace` when it exists.

## 2. Check and list

```bash
node "${CLAUDE_SKILL_DIR}/../ship-task/scripts/cleanup.mjs" '{"task":"<task folder>","workspace":"<file>","repos":[{"main":"<main checkout>","worktree":"<path>","branch":"<branch>","merged":"<sha>"}]}'
```

All paths absolute; leave `workspace` out when there is none. This lists only.

For each repo that is not `BLOCKED` and still has its worktree, list the reports too: from the worktree root, `bash "${CLAUDE_SKILL_DIR}/../copy-reports/scripts/copy-reports.sh" "<task folder>" --dry-run`. ship-task-with-speckit: this only shows what there is to copy. Ignore its warning about the task folder and the place it prints; the real place is in step 4.

Every repo `BLOCKED` → report the reasons and stop. No question.

## 3. Ask once

Show the script's list whole, one block per repo: volumes and `LOST` files cannot be brought back, so never shorten those lines. Add the reports that will be saved and where they go, and any task folder the copy script lists as `left`. Then ask with AskUserQuestion, naming only the repos that will be cleaned: "Remove <my-app, my-api> of task <NNN> from this device?" Auto mode asks too: nobody has seen this list yet.

The user wants to keep a `LOST` item → a folder: pass it to `copy-reports.sh` as an extra folder in step 4. A file: copy it where they say, before step 5.

No → stop, nothing changed.

## 4. Save the reports

Per repo that will be cleaned, from its worktree root, the same `copy-reports.sh` command without `--dry-run`. It fails → leave that repo out of step 5 and say why.

ship-task-with-speckit: the task folder sits inside the worktree and goes with it. When the dry run found reports to copy, make `<root>/<NNN>-<slug>-reports/` (one for the whole task; keep it when it exists), copy `status.md` into it, and give that folder to `copy-reports.sh` in place of the task folder.

## 5. Remove

`cd` to the current repo's main checkout first: a shell cannot stay in a folder that is gone. Then run the command of step 2 with `--apply`, without the repos that step 4 left out. It checks everything again and skips a blocked repo. Exit 2 means at least one repo was blocked or failed; read each repo's `→` line for what happened to it.

- Remove only through the script. It refused or failed → report its message as it is. Never go around it with `--force`, `rm`, `git restore` or `docker ... prune`: it stopped because something could be lost.
- Not touched: ship-task's task folder, main checkouts and their docker data, other tasks, the remote branch, shared caches.

## 6. Report

- Removed, kept and blocked, per repo, and where the reports are.
- A blocked repo: its reason and what the user can do, then `done` again. Uncommitted files → name them and give both ways, for the user to run: keep them (move them to a new branch; a commit on the task branch would block again), or throw them away (`git -C "<worktree>" restore <files>` for changed files, delete the untracked ones).
- Workspace file kept after a partial clean → say that it still lists the removed folders.
- This session runs in a removed worktree → tell the user to start the next one in the main checkout.
- The script gave no docker note → the `Total` line of `docker buildx du`, and `docker builder prune --filter until=168h` for the user to run: it clears build cache not used for 7 days, for every project.
- ship-task: one dated line in `log.md`: what was removed, what is left. On line 2 of `plan.md`, drop only the `Next:` steps that the merge settled, keep the rest (a check after the deploy, a follow-up), add what each repo left still needs, and end with `device cleaned <date>` when every repo is clean. Leave line 3 as it is: a second `done` reads it. ship-task-with-speckit: write nothing, and say that the task folder is now only in the merged branch (in the main checkout once the target branch is pulled).
