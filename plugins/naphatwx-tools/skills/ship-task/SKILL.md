---
name: ship-task
description: Carry one feature, bug fix or hotfix from idea to a merge-ready branch in fixed phases - plan (grilling, with an optional auto-answer), a plan stop, code, a stop for the user, review, tests, docs, pre-merge gate. The plan is saved as a tasks/NNN-slug/ folder (plan.md, tasks.md, decisions.md, ...). Works on any project. Run it as "/ship-task <what you want>", or "/ship-task <number>" to resume. Slash only.
argument-hint: <what-you-want | task number [phase | summary] | (empty = status)>
disable-model-invocation: true
---

# Work Flow

The project's own rules come from its guide files and its **flow profile**.

## User Input

```text
$ARGUMENTS
```

If `$ARGUMENTS` above is not filled in (agents other than Claude Code), use the text the user gave with this request as the input.

## Phases

```text
Setup               tasks/ at the project root
Phase 1  Plan       grilling (YOU, or auto-answer) → draft the task files → spec verify
   ■ PLAN STOP: summary of the plan; "implement" to go on
Phase 2  Code       owners split as the repo says, contract owner first; code only: no test files, no checks
   ■ USER CHECKPOINT: always stop here
Phase 3  Review     fresh reviewers + cross-app check; auto-fix repo-rule findings, ask about requirement ones
Phase 4  Tests      write tests, run nothing
Phase 5  Docs       update the docs the profile lists, final summary
Phase 6  Pre-merge  merge the target branch in, fix numbers, then THE gate
```

Phase 2, the checkpoint and Phase 4 are below. For the others, read **only the reference file for the phase you are entering**.

| Phase | Read |
|---|---|
| Start, any phase | [references/profile.md](references/profile.md), [references/roles.md](references/roles.md) |
| 1, or any edit to a plan | [references/plan.md](references/plan.md), then the templates it picks |
| 3, 5 | [references/review-docs.md](references/review-docs.md) |
| 6, or a gate the user asks for | [references/pre-merge.md](references/pre-merge.md) |
| `summary` | [references/summary.md](references/summary.md) |

## Start

1. **Setup**, before anything else.
   1. `tasks/` at the repo root (`git rev-parse --show-toplevel`). Missing → create it and say so in one line.
   2. Next number = 1 + the highest `NNN` in `tasks/` of this repo, its worktrees (`git worktree list`) and the profile's `Other checkouts` (001 when none). Skip a missing folder.
      A new task uses it; say it in one line: "Next: 043 (highest 042 in ../my-repo-2)".
2. **Parse the input.**
   - Empty → list every `tasks/*/plan.md` not at `Phase: done`, with its number, phase and next step; ask which to pick up. Stop.
   - A task number (`043`) or a task folder → resume at the phase in its `plan.md` status line. A phase name after it (`plan`, `code`, `tests`, `review`, `docs`, `pre-merge`) re-runs that phase, only if the task already reached it.
   - A task number followed by `summary` → write `summary.md` for that task (`references/summary.md`), then stop. It changes no status. `summary` with no number → ask which task.
   - Anything else → a new task. The whole input is what the user wants.
3. **Load the project profile** (`references/profile.md`). Missing parts → ask once, then go on.
4. **Status**: at the end of every phase, update three things in `plan.md`:
   - Line 2, the status line: `- Phase: 1 | 2 | checkpoint | 3 | 4 | 5 | 6 | done · Apps: <apps> · Target: <branch> · Next: <one line>`
   - Line 3: `- Branch: <branch per repo> · Updated: <today>`
   - `## Status`: what is done, what is written but not run, open questions and reviews, the next steps. A snapshot: replace its lines, never add to them. A new session resumes from it.
   - History (what changed, test runs, things found) goes to `log.md`, 1–3 dated lines per phase.
5. **Task files.** `plan.md` is read on every resume. Read `tasks.md`, `decisions.md`, `contracts.md` and `research.md` only when the step needs them; never read `log.md` to resume.
6. **Old plans.** A `plan.md` without `## Status` or IDs (A#, D#, T#), with `## Order` or `## Dependencies & assumptions`, or with `## Decisions` or `## Data / API` inside it, is an older shape. Before its next phase, offer once to move it to the current files (`references/plan.md` → 4. Draft). Move it only on a yes: regroup, keep every current fact and every ID, drop struck text, move history to `log.md`.

## Phase 2: Code

1. **Split into scopes.** Split the non-`[TEST]` tasks into owner scopes by the profile's `Agent split` (`references/profile.md`). Tasks outside every scope (root config, env examples) → the main agent does them.
2. **Order.** Follow each task's `after:`. With codegen in the profile, the owner of the contract scope goes first; the scopes that use the contract start after it. Scopes with no link start at the same time.
3. Start one **owner** per scope, `MODE: code` (`roles.md`), with its task ids, the path to the task folder, its scope's folders and guides, and its codegen command if any. Owners that start at the same time go in one message.
4. Keep each owner's id: a later fix goes back to the same instance (SendMessage when the agent has it).
5. Follow-up owners from the profile start after the owner of their scope, `MODE: code`.
6. An owner reports an edit outside its scope → route it to that scope's owner, or do it yourself if it is main-agent territory.
7. Tick the done tasks in `tasks.md` and cut each to one line (`references/plan.md` → Tasks).

## User checkpoint

Stop and end the turn. Report:

- The task folder path.
- What was built and the files changed, per scope.
- How to try it by hand: the plan's `## Verify locally` steps, updated to what was built. Mention the `play-scenarios` skill if the task has use cases.
- Plainly: no tests are written yet and no build, lint or typecheck has run. The user can ask for a gate at any time.

Then wait. "continue" / "review" → Phase 3. Change requests → same owners, back to Phase 2 (Phase 1 if the plan changes), then stop here again.

## Phase 4: Tests

1. **Unit tests**: the owner of each changed scope, `MODE: tests`, the same instance when it is still reachable. It covers the files it changed plus its `[TEST]` tasks, and every A# and E# those tasks cite.
2. **Integration tests**: if the profile has them, the integration test owner, `MODE: tests`, for the added or changed behavior. Use the project's test skill or guide.
3. A test that cannot pass without a code change is a real bug: never change the test. Its owner fixes the code (`MODE: fix`), then a fresh reviewer checks only that fix.
4. **Coverage check** (main agent): every A# and E# in `plan.md` has a test (`tasks.md` cites them). A gap goes back to its owner, `MODE: tests`.
5. Tick the `[TEST]` tasks and cut each to one line. Report what was written, per scope.

## Hard rules

- **The flow runs on its own** except for three stops: the grill in Phase 1 (none with auto-answer, after scope), the plan stop, and the checkpoint.
- **The plan stop always stops.** Code starts only when the user says "implement".
- **Phase 1 edits nothing but the task folder.** Do not use plan mode: its exit asks for an approval this flow does not have.
- **The checkpoint after Phase 2 always stops.** End the turn. Go on only when the user says so ("continue", "review").
- **Phases 1–5 run no checks and no tests.** No build, lint, typecheck, unit test or integration test. The only automatic gate is in Phase 6.
- **A gate the user asks for runs at any time.** Report the result and stop. Do not fix unless asked.
- **Phase 2 never creates or edits a test file.** Tests come in Phase 4, after the user confirms the behavior and the review fixes are in.
- **The main agent orchestrates.** App code is changed by an owner sub-agent (`references/roles.md`), even a one-line edit. The main agent edits only `tasks/`, root config and docs.
- **The repo decides the split.** How many owners, reviewers, spec verifiers and gate runners start, and what each one covers, follows the profile's `Agent split`.
- **Keep it flat.** Only the main agent starts sub-agents. Owners, reviewers and gate runners never start their own.
- **A reviewer is always a fresh instance.** The instance that wrote the code never reviews it or verifies its plan.
- **One code round per phase.** Plan every edit across every scope, then start all owners at once.
- **No commit, push or merge** unless the user asks, except the Phase 6 merge of the target branch, which the user started by entering Phase 6.
- **Never fix a pre-existing failure inside the task.** Report it as a separate task.
- **A change after `Phase: done` is a new task.** It gets its own folder and cites the old one.

## Decisions without the user

- A step that fails or loops more than 3 times → stop and report the blocker.

## Agents without sub-agents

If the agent cannot start sub-agents, run each role yourself, one scope at a time:

- Before each role, re-read the guide files of that scope.
- For a review, read only the diff and the rules, as if you had not written the code.
- Say in the report that roles ran in one context.
