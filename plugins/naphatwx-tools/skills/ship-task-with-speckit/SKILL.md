---
name: ship-task-with-speckit
description: Carry one feature, bug fix or hotfix from idea to a merge-ready branch in fixed phases ("auto mode" runs them all with no stop, commits and pushes each phase, and leaves the MR for the user to review), with Spec Kit (github/spec-kit) writing the plan and the code - plan (speckit specify, clarify, plan, tasks, analyze), a plan stop, code (speckit implement), a stop for the user, review (speckit converge + fresh reviewers), tests, docs, pre-merge gate. The plan is a specs/NNN-slug/ folder. "/ship-task-with-speckit setup" installs Spec Kit core in a repo. After the merge, "/ship-task-with-speckit <number> done" removes the task's worktrees, local branches and docker containers and volumes from this device. Works on any project. Slash only.
argument-hint: <setup | [auto mode] what-you-want | task number [phase | readme | done] | (empty = status)>
disable-model-invocation: true
allowed-tools: Bash(git rev-parse:*), Bash(git worktree list:*), Bash(git status:*), Bash(git diff:*), Bash(git log:*), Bash(git ls-tree:*)
---

# Work Flow with Spec Kit

The project's own rules come from its guide files, its Spec Kit constitution and its **flow profile**.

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

## Phases

```text
Setup               .specify/ in the repo (else: run "setup")
Phase 1  Plan       explore → speckit specify → clarify rounds (YOU, or auto-answer)
                    → speckit plan → speckit tasks → speckit analyze + spec verify
   ■ PLAN STOP: summary of the plan; "implement" to go on
README              task README.md from the confirmed plan
Branches            per repo: GitLab branch + draft MR, then local worktree; the task folder moves into it; 2 or more repos: a VS Code workspace file
Phase 2  Code       owners run speckit implement on their tasks; code only: no test files, no checks
   ■ USER CHECKPOINT: always stop here
Phase 3  Review     speckit converge + 3 fresh reviewers per scope (standard, requirement, cleanup) + cross-app check; auto-fix standard and cleanup findings, ask about requirement ones
Phase 4  Tests      owners run speckit implement on the [TEST] tasks; run nothing
Phase 5  Docs       update the docs the profile lists, task README.md, final summary
Phase 6  Pre-merge  merge the target branch in, fix numbers, THE gate, then the deployment plan
Done                after the merge, when the user says "done": clean this device
```

With `auto mode` the ■ stops are skipped and each phase ends in a commit and push (below).

README, Branches, Phase 2, the checkpoint and Phase 4 are below. For the others, read **only the reference file for the phase you are entering**.

| Phase | Read |
|---|---|
| `setup` | `${CLAUDE_SKILL_DIR}/references/setup.md` |
| Start, any phase | `${CLAUDE_SKILL_DIR}/../ship-task/references/profile.md`, `${CLAUDE_SKILL_DIR}/../ship-task/references/roles.md` |
| 1, or any edit to a plan | `${CLAUDE_SKILL_DIR}/references/plan.md` |
| 3, 5 | `${CLAUDE_SKILL_DIR}/references/review-docs.md` |
| README, 5, `readme` | `${CLAUDE_SKILL_DIR}/../ship-task/references/readme.md` |
| 6, or a gate the user asks for | `${CLAUDE_SKILL_DIR}/references/pre-merge.md` |
| `done` | `${CLAUDE_SKILL_DIR}/../ship-task/references/done.md` |

## Auto mode

On when the input has `auto mode` (`/ship-task-with-speckit auto mode add CSV export`, `/ship-task-with-speckit 043 auto mode`), or the user says `auto mode` at any stop. Write `Mode: auto` on `status.md` line 2; a resume of that task stays in auto mode.

Run every phase in order and ask the user nothing:
- **Plan.** The decider (ship-task's `references/roles.md`) answers every clarify question and every question a Spec Kit skill stops on, the scope question too: the input is the scope. No plan stop: fill `## Status`, show the plan stop summary, then go on as if the user said "implement".
- **Anything the flow would ask** (profile gaps, a deferred question, `requirement` findings and tasks, extra review tracks, the hotfix branch) → the decider settles it, marked `(auto)` in `log.md`. A base branch the guides do not name → the GitLab project's default branch. A gate command the profile lacks → leave that check off and note it under `## Status`.
- **No checkpoint.** Phase 2 goes straight to Phase 3, Phase 5 straight to Phase 6.
- **Commit and push at the end of each phase**, in each repo's worktree, only when the phase changed files there. Stage only the task's changes (never `.specify/feature.json`), then `git push origin <branch>`. Never `--no-verify`, force-push or amend. A commit hook fails → the owner of the scope fixes it (`MODE: fix`), then commit again.

  | Phase | Commit message |
  |---|---|
  | 2 | `<feat\|fix>(<area>): <spec title>`, with the task folder `specs/NNN-slug/` |
  | 3 | `fix(<area>): review fixes` |
  | 4 | `test(<area>): tests for <spec title>` |
  | 5 | `docs(<area>): <spec title>` |
  | 6 | the merge commit, `chore(<area>): renumber …`, `fix(<area>): gate fixes` |

- **End.** After the deployment plan, set the MR description (`update_merge_request`) to the spec summary, what was built per app, tests written and the task number. Keep the MR in draft. Report the MR URLs for the user to review.
- **Still stop** for a blocker: a step that fails more than 3 times, no GitLab MCP, a branch or worktree folder that already exists, a Constitution Check that only a rule change would fix.

## Spec Kit skills

- Spec Kit installs its skills into the repo (`speckit-specify`, `speckit-clarify`, `speckit-plan`, `speckit-tasks`, `speckit-analyze`, `speckit-implement`, `speckit-converge`, ...). Run each with the Skill tool, e.g. `speckit-specify` with `<text>`.
- The phase decides what a skill may do. Each call passes the limits of its phase in its input ("run no build, lint, typecheck or test", "skip [TEST] tasks").
- A skill that stops to ask the user (a checklist gate, a question) → pass the question to the user, or to the decider under auto-answer or auto mode (`${CLAUDE_SKILL_DIR}/references/plan.md`).
- Before any skill call on a task, write its folder to `.specify/feature.json` (`{ "feature_directory": "specs/NNN-slug" }`) of the checkout the skill runs in, so the skill works on that task. After Branches, that is the task's worktree.

## Start

1. **Parse the input.**
   - `setup` → follow `${CLAUDE_SKILL_DIR}/references/setup.md`. Stop.
   - Empty → list every `specs/*/status.md` of this repo and its worktrees (`git worktree list`) not at `Phase: done`, with its number, phase and next step; ask which to pick up. Stop.
   - A task number (`043`) or a task folder, found in `specs/` of this repo or its worktrees → resume at the phase in its `status.md`. A phase name after it (`plan`, `code`, `tests`, `review`, `docs`, `pre-merge`) re-runs that phase, only if the task already reached it. Write the status line links first (below). Branches already cut → then run the workspace file step (Branches, step 6) and record a new file (step 7).
   - A task number followed by `readme` → re-write that task's `README.md` (`${CLAUDE_SKILL_DIR}/../ship-task/references/readme.md`), then stop. It changes no status. `readme` with no number → ask which task.
   - `done`, after a task number or alone, also as a later message in this session → `${CLAUDE_SKILL_DIR}/../ship-task/references/done.md`, then stop. Skip steps 2 and 3. It is not a resume: no profile, no links, no other phase file. Alone → the task this session is on; none → ask which task.
   - Anything else → a new task, feature or bug fix alike. The whole input is what the user wants.
   - `auto mode` anywhere in the input turns on auto mode (above) and is not part of the task.
2. **Spec Kit check.** No `.specify/` at the repo root (`git rev-parse --show-toplevel`), or no `speckit-*` skills → stop: "Spec Kit is not set up here. Run `/ship-task-with-speckit setup`."
3. **Load the project profile** (`${CLAUDE_SKILL_DIR}/../ship-task/references/profile.md`). Missing parts → ask once (auto mode: the decider fills them), then go on.
4. **Status**: at the end of every phase, update `specs/NNN-slug/status.md` (`${CLAUDE_SKILL_DIR}/assets/status-template.md`):
   - Line 2, the status line: `- Phase: 1 | 2 | checkpoint | 3 | 4 | 5 | 6 | done · Apps: <apps> · Target: <branch> · Next: <one line>`, plus ` · Mode: auto` in auto mode
   - Line 3: `- Branch: <branch per repo> · Updated: <today>`
   - Line 4: `- Links: …` (Status line links, below). No URL yet → leave it out.
   - `## Status`: what is done, what is written but not run, open questions and reviews, the next steps. A snapshot: replace its lines, never add to them. A new session resumes from it.
   - History (what changed, test runs, things found) goes to `log.md` in the same folder, 1–3 dated lines per phase.
5. **Task files.** `status.md` is read on every resume. Read the Spec Kit files (`spec.md`, `plan.md`, `tasks.md`, `research.md`, `data-model.md`, `contracts/`, `quickstart.md`) only when the step needs them; never read `log.md` to resume.

## Status line links

The task's issue, MR (any number per repo, any repo) and docs (specs included) URLs go on the user's status line. No other kind of URL: no designs, pipelines or app pages.

- **Record**: `status.md`, `- Links: [<label>](<url>) · [<label>](<url>)`, in the order they came up. Label: the key for an issue, `<project>!<number>` for an MR, else a name of 1–3 words.
- **Show** (Claude Code only): write the whole `Links:` line to `~/.claude/session-links/${CLAUDE_SESSION_ID}` (create the folder if needed), replacing the file, one `<label> <url>` per line.
- **When**: the task folder is first written, a task is resumed, the MRs are made, and any time a new issue, MR or docs URL comes up, from the user or from your own work.
- Take each URL as it is. Never open or verify it, and never limit how many there are.
- No `Links:` line (an older task): build it from the issue, MR and docs URLs in `status.md`.

## README

Runs when the user says "implement" at the plan stop, before Branches. Write the task `README.md` (`${CLAUDE_SKILL_DIR}/../ship-task/references/readme.md`), then go on. Phase 5 writes it again from the code.

## Branches

Runs once, when the user says "implement" at the plan stop. A repo added to the task later → run it again. Skip steps 2–5 for a repo whose branch is already on `status.md` line 3; step 6 always runs.

1. **Repos.** The current repo, plus every other repo the plan touches (`plan.md`, the app tags in `tasks.md`). Another repo's local checkout is not known → ask. **`<root>`** is the parent folder of the current repo's main checkout (the first entry of `git worktree list`): every worktree of the task goes there, other repos' too.
2. **Base branch**, per repo: the branch the user's guides name for that repo (global and repo `CLAUDE.md` / `AGENTS.md`, e.g. a repo → base / MR target branch table). None → ask the user with AskUserQuestion, one question per such repo, all in one call (auto mode: the GitLab project's default branch). Never assume `main`, `master` or `dev`.
3. **Branch and draft MR**, per repo, through the GitLab MCP. Pick the server, the project and the assignee the way the `naphatwx-tools:create-merge-request` skill does. No GitLab MCP → stop and say so.
   - Name: the repo guide's branch rule, else `<feature|fix|hotfix>/<NNN>-<slug>`.
   - `create_branch`: `branch: <branch>`, `ref: <base>`. The branch already exists → stop and ask.
   - `create_merge_request`: `source_branch: <branch>`, `target_branch: <base>`, `draft: true`, `title: Draft: <type>(<area>): <spec title>`, `description:` the spec's summary and the task number, `assignee_ids: [<whoami id>]`, `remove_source_branch: true`.
   - An open MR for the branch already exists → keep it.
   - The MR call fails → report the error as it is and go on. The branch stays.
4. **Worktree**, per repo, run in its checkout: `git fetch origin <branch>`, then `git worktree add --track -b <branch> "<root>/<repo>-<NNN>-<slug>" origin/<branch>`. The folder already exists → stop and ask.
5. **Move the task folder** into the current repo's worktree: `specs/NNN-slug/` → `<worktree>/specs/NNN-slug/`. Write `.specify/feature.json` there. From here on the task folder lives in the worktree and ships with the branch.
6. **Workspace file**, only when the task has 2 or more repos: `<root>/<NNN>-<slug>.code-workspace`.

   ```json
   {
     "folders": [
       { "name": "<repo-1> (<NNN>)", "path": "<repo-1>-<NNN>-<slug>" },
       { "name": "<repo-2> (<NNN>)", "path": "<repo-2>-<NNN>-<slug>" }
     ]
   }
   ```

   - Order: the current repo's worktree, then the other repos' worktrees in the order they first appear in `plan.md`, then `tasks.md`. Never a main checkout, and no entry for the task folder: it is inside the first worktree.
   - Paths are relative to `<root>`: the worktree's folder name. A worktree of an older task can sit elsewhere (`../...`): use its real place.
   - The file already exists → keep it. Add only the missing folders (compare real paths, not names), and change nothing else in it.
   - Show the user, with full paths:
     - the workspace file
     - to open it: `open -a "Visual Studio Code" "<workspace file>"` on macOS (`code` may not be installed), `code "<workspace file>"` on other systems
     - in Claude Code, to start a new session with every repo: `cd "<current repo's worktree>" && claude --add-dir "<other worktree>" ...`, with every other worktree
7. Record it: `status.md` line 2 `Target: <base per repo>`, line 3 `Branch: <repo>: <branch> (<worktree's folder name in <root>>)`, the MR URLs and the workspace file (if any, its file name) in `## Status`, one line in `log.md` that names the workspace file too. No absolute paths here: the task folder ships with the branch.
   - Add the MRs to the status line links (above).
8. From here on, owners, reviewers, gate runners and every Spec Kit skill call work in the worktree of their repo, never the main checkout.

## Phase 2: Code

1. **Split into scopes.** Split the non-`[TEST]` tasks in `tasks.md` into owner scopes by the profile's `Agent split` (`${CLAUDE_SKILL_DIR}/../ship-task/references/profile.md`). Tasks outside every scope (root config, env examples) → the main agent does them.
2. **Order.** Follow the phases and dependencies in `tasks.md`. With codegen in the profile, the owner of the contract scope goes first; the scopes that use the contract start after it. Scopes with no link start at the same time.
3. Start one **owner** per scope, `MODE: code` (`${CLAUDE_SKILL_DIR}/../ship-task/references/roles.md`), with its worktree, its task ids, the path to the task folder, its scope's folders and guides, and its codegen command if any. Add one line to its prompt: `Use: the speckit-implement skill, for these task ids only; skip [TEST] tasks; run no build, lint, typecheck or test.` Owners that start at the same time go in one message, except owners that run codegen: those start one after the other.
4. Keep each owner's id: a later fix goes back to the same instance (SendMessage).
5. Follow-up owners from the profile start after the owner of their scope, `MODE: code`.
6. An owner reports an edit outside its scope → route it to that scope's owner, or do it yourself if it is main-agent territory.
7. Check that the done tasks are ticked in `tasks.md`.

## User checkpoint

Auto mode: skip it, go to Phase 3. Otherwise stop and end the turn. Report:

- The task folder path.
- The workspace file, if any: its path and both commands (Branches, step 6).
- What was built and the files changed, per scope. Name any file Spec Kit touched outside the plan (ignore files, config).
- How to try it by hand: the steps in `quickstart.md`, updated to what was built. Mention the `naphatwx-tools:play-scenarios` skill if the task has use cases.
- Plainly: no tests are written yet and no build, lint or typecheck has run. The user can ask for a gate at any time.

Then wait. "continue" / "review" → Phase 3. Change requests → same owners, back to Phase 2 (Phase 1 if the spec changes), then stop here again.

## Phase 4: Tests

1. **Unit tests**: the owner of each changed scope, `MODE: tests`, the same instance when it is still reachable. Its prompt adds: `Use: the speckit-implement skill, for these [TEST] task ids only; write the tests, run nothing.` It covers the files it changed and every requirement its `[TEST]` tasks cite.
2. **Integration tests**: if the profile has them, the integration test owner, `MODE: tests`, for the added or changed behavior. Use the project's test skill or guide.
3. A test that cannot pass without a code change is a real bug: never change the test. Its owner fixes the code (`MODE: fix`), then a fresh reviewer checks only that fix.
4. **Coverage check** (main agent): every FR-### and SC-### in `spec.md` has a test (`tasks.md` cites them). A gap goes back to its owner, `MODE: tests`.
5. Check that the `[TEST]` tasks are ticked. Report what was written, per scope.

## Hard rules

- **The flow runs on its own** except for three stops (and a base branch the guides do not name): the clarify rounds in Phase 1 (none with auto-answer, after scope), the plan stop, and the checkpoint. Auto mode has none of them.
- **The plan stop always stops**, except in auto mode. Code starts only when the user says "implement".
- **Phase 1 edits nothing but the task folder, `.specify/` and the status line links.** Do not use plan mode: its exit asks for an approval this flow does not have.
- **The checkpoint after Phase 2 always stops**, except in auto mode. End the turn. Go on only when the user says so ("continue", "review").
- **Phases 1–5 run no checks and no tests.** No build, lint, typecheck, unit test or integration test. The only automatic gate is in Phase 6.
- **A gate the user asks for runs at any time.** Report the result and stop. Do not fix unless asked.
- **Phase 2 never creates or edits a test file.** Tests come in Phase 4, after the user confirms the behavior and the review fixes are in.
- **The main agent orchestrates.** App code is changed by an owner sub-agent (`${CLAUDE_SKILL_DIR}/../ship-task/references/roles.md`), even a one-line edit. The main agent edits only the task folder, the workspace file, `.specify/`, root config and docs.
- **The repo decides the split.** How many owners, reviewers, spec verifiers and gate runners start, and what each one covers, follows the profile's `Agent split`. Phase 3 starts three reviewers per scope, one per finding group.
- **Keep it flat.** Only the main agent starts sub-agents. Owners, reviewers and gate runners never start their own.
- **A reviewer is always a fresh instance.** The instance that wrote the code never reviews it or verifies its plan.
- **One code round per phase.** Plan every edit across every scope, then start all owners at once.
- **Local runs in sequence, agent work in parallel.** Anything that uses this machine's processor (build, lint, typecheck, tests, codegen, running the app) runs one at a time, so the device does not overload. Sub-agents that only read, write, fix or review code start together in one message.
- **No commit, push or merge** unless the user asks, except the Branches step (a remote branch and draft MR made through the GitLab MCP) and the Phase 6 merge of the target branch. "implement" and entering Phase 6 start those. Auto mode also commits and pushes each phase. Never merge the MR itself.
- **Remove worktrees, branches and docker data only through `done`**, after the user says yes to its list. Auto mode never starts it.
- **No Spec Kit installs inside a task.** Extensions, presets and upgrades are for `setup` or the user.
- **Never fix a pre-existing failure inside the task.** Report it as a separate task.
- **A change after `Phase: done` is a new task.** It gets its own folder and cites the old one.

## Decisions without the user

- A step that fails or loops more than 3 times → stop and report the blocker.
