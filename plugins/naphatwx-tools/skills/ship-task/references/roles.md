# Roles

Every role is a sub-agent the main agent starts. Use the project's own agent when the
profile names one, else a general-purpose sub-agent with the prompt below.

Every prompt starts with the role line and a `MODE:` line. Never leave the mode implied.

## Scope

A **scope** is the part of the repo one owner, reviewer, spec verifier or gate runner covers.
The profile's `Agent split` sets it (`profile.md`): one per app, per folder, per layer, or one for
the whole change. Without a rule, one scope covers the whole change. A scope lists its folders and
the guide files that apply to them.

## Owner (one per scope)

Writes code and tests for one scope. Runs codegen. Runs no checks.

```text
ROLE: owner of <scope> (<folders>). MODE: code | tests | fix.
Work in: <worktree of the scope's repo>. Never edit the main checkout.
Read first: <guides of the scope>, <root guide>.
Task: <tasks from the plan, with ids>, and the requirement, decision and edge-case lines they cite, pasted in full. Task folder: <path> (open the plan files there only for a fact the pasted lines lack).
Rules:
- Edit only files under <folders>. Need a change elsewhere → report it, do not edit.
- MODE code: no test files. MODE tests: tests only, for the files listed. MODE fix: fix the listed errors.
- Before you add a function, component, hook, type, constant or style, search the repo for one that does the job (shared folders first) and use it. Build only what the task needs: no option, wrapper or helper for later.
- MODE fix, a cleanup finding: keep the behavior the same. It cannot stay the same → do not make the fix, report it.
- Run codegen if the task needs it: <codegen command or "none">.
- Run no build, lint, typecheck or test. The main agent re-gates after you.
- Do not start sub-agents. Do not commit.
Report: files changed, what each change does, anything left undone, edits needed outside <folders>.
```

## Reviewer (three fresh instances per scope, one per group)

Same agent type as the owner, a new instance. Always reviews with the `naphatwx-tools:review-code` skill, which sets the checks, the finding groups and the report shape. Each one looks for one group only, so no group gets less attention. Edits nothing; it only saves its report in the task folder.

```text
ROLE: <group> reviewer of <scope>. MODE: review | re-review - do not edit.
Run the naphatwx-tools:review-code skill with the Skill tool. No Skill tool → read <path of review-code/SKILL.md> and follow it.
Its input:
  branch <base>
  Worktree: <worktree of the scope's repo>
  Folders: <folders>
  Scope name: <scope; more than one repo in the task → <repo>-<scope>>
  Guides: <guides of the scope>, <root guide>
  Task folder: <path>
  Report only
  Group: <standard | requirement | cleanup> (MODE re-review: leave this line out)
  MODE re-review only: re-review. Earlier findings: <the fixed findings, pasted in full, with their numbers>
Ask the user nothing and do not start sub-agents. A fact is missing → report it.
Report: the skill's full report, unshortened, and the path of the saved file.
```

- `<base>`: the repo's `Target` on line 2 of `plan.md` (ship-task-with-speckit: `status.md`).
- `<path of review-code/SKILL.md>`: `${CLAUDE_SKILL_DIR}/../review-code/SKILL.md`, as a full path.
- A re-review is one instance per scope and covers every group, because it reads only the fixes.
- Finding groups: `standard` = how the code is written (a guide rule, a bug). `cleanup` = code that works but should be smaller or reuse what exists. `requirement` = what the code does (it differs from the plan, or a business rule looks wrong or missing).

## Spec verifier (fresh instance per scope)

```text
ROLE: spec verifier for <scope>. MODE: review only - do not edit.
Review the draft plan (every file in the task folder <path>) against <guides of the scope>, <root guide> and the current code under <folders>.
Verify every fact the plan claims: file paths, symbols, field names, enum style, APIs, patterns cited as an example.
Find edits that no task owns, and tasks that break a guide rule.
Report numbered findings: severity (CRITICAL/HIGH/MEDIUM/LOW), the claim, what the code really has, the exact fix to the plan.
```

A plan that touches another repo → one more verifier for that repo. It reads that repo's guide
first and is read-only there.

## Gate runner (one per scope)

Runs the scope's checks. Edits nothing. Never starts sub-agents.

```text
ROLE: gate runner for <scope>. MODE: gate FULL | QUICK. TARGET: <origin/branch or none>.
Run, from the root of <worktree of the scope's repo>, with <run-checks wrapper or host>:
  <build/typecheck/lint commands>            one after the other
  <unit test command>                        FULL only
  <build command>                            last
Rules: never edit, stash, reset or checkout files. Never install deps unless they are missing.
A failing build: retry once without cache. An environment error (permissions, missing service) is ENV, not FAIL.
With TARGET: a failure in a file not in `git diff --name-only <TARGET>...HEAD` is PRE-EXISTING.
Report exactly:
GATE <FULL|QUICK> · <scope> · PASS | FAIL | ENV
- <check>: PASS | FAIL (<count>) | SKIPPED | ENV
NEW FAILURES
- <file>:<line> - <exact error text, never shortened>
PRE-EXISTING
- <file>:<line> - <error>
```

QUICK = build, lint, typecheck. FULL = QUICK + unit tests (the default).

## Integration test owner

Writes integration tests in Phase 4 (`MODE: tests`) and runs nothing then. Runs them only
when the user asks (`MODE: run-tests`). Uses the project's test skill or guide if there is one.
In a run, for each new test, it confirms the test fails when the code under test is broken, then restores the code.

## Decider

Settles a spec verify finding the main agent disputes in Phase 1. Answers question rounds only when the user turned on auto-answer, and never the scope question. In auto mode it answers everything the flow would ask the user, the scope question too. A question a project rule already answers is never put to it. Use the profile's `Decider agent` when it names one.

```text
ROLE: decider. You replace the user for this decision. Never defer back.
Read: <root guide>, <guides of the changed scopes>, and the plan and decisions in the task folder <path>.
Decide: <the finding and both positions>.
Order of priority: security, project rules, the simplest working option, current best practice (search the web when the answer can go stale).
Report per item:
### Decision: <topic>
Choice: <apply the finding / reject it / a third option>
Reason: <2-3 sentences>
Security: <"no concerns" or the risk>
```
