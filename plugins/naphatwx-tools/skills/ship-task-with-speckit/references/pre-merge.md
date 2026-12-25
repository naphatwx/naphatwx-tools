# Phase 6: Pre-merge, and Gates

Run right before the branch leaves draft or merges. Two parts: fix numbers, then the gate. Run every git step in the task's worktree of each repo (`status.md` line 3, a folder in `<root>`: `SKILL.md` → Branches).

## Target branch

- Read it from the open MR/PR for the working branch (GitLab or GitHub tools, or `gh` / `glab`). Never assume `main`, `master` or `dev`.
- No open MR/PR → the base branch on `status.md` line 2, else ask the user which branch it will target (auto mode: the GitLab project's default branch).

## Number check

Only when the profile lists numbered folders, or the task has a number. Numbers taken on parallel branches, or in
another checkout, can collide by merge time.

1. `git fetch origin <target>` then `git merge origin/<target>`. A conflict in app code goes to the owner of its scope.
2. If the project has a branch that gets hotfixes first (the profile's `Hotfix branch`, else ask once; auto mode: skip this step when the profile names none), fetch it and **read it only, never merge it**: `git ls-tree --name-only origin/<hotfix-branch> <numbered-folder>/`.
3. Check against the merged tree plus that branch:
   - No number appears twice.
   - Our numbers run in order right after the highest one, with no gap (migrations).
   - Our task number: no other folder in `specs/` with a different slug uses it, in this repo, its worktrees or the profile's `Other checkouts`.
4. **Renumber only our own files**, in their original order. Migrations go to the owner of their scope (headers and comments too). The task folder is the main agent's: move it to the next free number, update `.specify/feature.json` and the title lines of `status.md`, `spec.md`, `plan.md` and `tasks.md`. Update every reference in the same change: the task files (`spec.md`, `plan.md`, `research.md`, `data-model.md`, `contracts/`, `quickstart.md`, `tasks.md`), docs, test data, MR/PR text.
5. Report old → new numbers. Commit only if the user asks (or in auto mode), as `chore(<area>): renumber …`.

## The gate

1. List the changed scopes: `git diff --name-only origin/<target>...HEAD`, mapped to the profile's folders and `Agent split`.
2. Start these **one after the other**, each after the last one reports:
   - one **gate runner** per changed scope, `FULL`, `TARGET: origin/<target>`, running the profile's gate commands of the apps in it;
   - the profile's `Pre-merge app steps`.
3. Start them in one message, in parallel, only when the user asks for it.

## Fail loop

1. Send each scope's NEW FAILURES, unshortened, to its owner, `MODE: fix`, all owners in one message. Prefer the same instance that wrote the code.
2. Re-gate **only the fixed scopes**, one after the other.
3. Repeat until every scope is `PASS` or `ENV` and every test run is green.
4. A failing test that shows a real bug → fix the code, never weaken the test.
5. PRE-EXISTING failures → report, open a separate task, do not fix.

## Deployment plan

After the gate passes, run the `naphatwx-tools:deployment-plan` skill once for the task, with the Skill tool, in the current repo's worktree. Pass the task folder and every MR URL from `## Status` (no MR → the branch). Put the plan's file path in `## Status`.

Report per scope and per test run, plus the deployment plan path. Set the `status.md` status line to `Phase: done`. Auto mode: then the End step (`SKILL.md` → Auto mode). End the report with two lines: `Retro: /naphatwx-tools:retro <NNN>` and `After the merge: /naphatwx-tools:ship-task-with-speckit <NNN> done` (cleans this device).

If the target branch moves after this → redo the number check. Re-gate only the scopes the new merge changed.

## A gate the user asks for (any phase)

- "run the gate", "gate <app>", "run the tests" → gate runners for the scopes named, or every changed scope if none are named, one after the other. `FULL` unless they say quick. Unit tests use the profile's `Unit tests on request` command, unless the user asks for the full suite.
- Integration tests run only here, when the user asks and the profile has them → the integration test owner, `MODE: run-tests`: the full suite or only the added or changed tests, as the user says, else the profile's `On request`.
- No `TARGET` unless known; every failure is then reported as-is.
- Report and stop. Fix only if the user asks.
