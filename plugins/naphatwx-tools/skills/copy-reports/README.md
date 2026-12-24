# copy-reports

Copies report output from a git worktree into the task folder of `ship-task` or `ship-task-with-speckit`, so it is not lost when the worktree is deleted. The worktree copy is never deleted.

## When to use it

- You are done with a worktree and want to keep its e2e-test, smoke-test or deployment-plan output with its task.
- Run it by hand: `/copy-reports 043` (a task number or a task folder; with none, it asks). Agents never start it on their own.

## What it copies

| Folder | Made by |
|--------|---------|
| `**/e2e-results/` | `e2e-test` |
| `scripts/smoke/results/` | `smoke-test` |
| `deploy-plans/` | `deployment-plan` |
| any extra folder you name | you |

## Where it goes

`<task folder>/reports/<repo>/<same path as in the repo>`, e.g. `043-csv-export/reports/my-app/deploy-plans/`. One folder per repo, so a task that spans repos keeps them apart.

## Options

- `--dry-run`: list what would be copied, change nothing.
- Extra folders: `/copy-reports 043 docs/screenshots`.

## Safety

- Copies, then checks the copy with `diff -r`. Never deletes anything in the worktree.
- One copy per spec: a spec folder (or `_adhoc/`) under `e2e-results/` or `scripts/smoke/results/` that the task folder already has → the newer copy wins. A newer worktree copy replaces it after the copy check; a newer copy in the task folder is kept. Use `--dry-run` to see which side wins.
- Anything else never overwrites: a name already taken with other content is saved as `<name>-wt-<branch>`. Running it again does not make a second copy.
- Task folders themselves (`tasks/`, `specs/`) are not copied. Ones that are not in git are listed as `left`, and a task folder inside the worktree gets a warning.
- Skips files tracked by git and folders that are symlinks.
