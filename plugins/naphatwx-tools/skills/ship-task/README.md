# ship-task

Carries one feature, bug fix or hotfix from idea to a merge-ready branch, in the same phases on every project.

## When to use it

- You start a feature, bug fix or hotfix and want a fixed flow: plan, code, your review, AI review, tests, docs, pre-merge gate.
- Needs Matt Pocock's `grilling` skill: `/plugin install mattpocock-skills@claude-plugins-official`.
- You want sub-agents to write the code, split the way the repo's rules say, and fresh sub-agents to review it.
- Run: `/ship-task add CSV export to the users page` (add `auto-answer` to skip the grill after scope), or `/ship-task 043` to resume task 043, or `/ship-task` for status.
- Add `auto mode` (`/ship-task auto mode add CSV export`) to run every phase with no stop and no question: it commits and pushes each phase to the task branch and leaves the draft MR for you to review.
- Phase 5 writes `<tasks folder>/043-slug/README.md`: one standalone file that explains the whole feature (what, why, how to try it, key decisions), with no progress, status or IDs. `/ship-task 043 readme` re-writes it at any time.
- After `Phase: done`, run `/naphatwx-tools:retro <NNN>` to see the time per phase and your working stats.
- After the MR is merged, run `/ship-task 043 done` (or say `done` in the task's session) to clean your device.
- Slash only. The agent never starts it by itself.

| You want | Use instead |
|----------|-------------|
| A full HTML plan of a feature, no code | `naphatwx-tools:design-feature` |
| Only the use cases and scenarios | `naphatwx-tools:generate-use-case` |
| A review of a diff you already have | `naphatwx-tools:review-code` |
| To try the scenarios by hand on the running app | `naphatwx-tools:play-scenarios` |

## How it works

```mermaid
flowchart TD
    START([/ship-task]) --> SU[pick the tasks folder for this repo, set by /ship-task setup]
    SU --> P0
    subgraph P0["Phase 1 - Plan (edits nothing but the plan)"]
        GR{{grilling: YOU answer, or auto-answer after scope}} --> DR[draft the NNN-slug/ files in the tasks folder]
        DR --> VER[spec verify: plan vs project rules, agent fixes]
        VER --> PS{{PLAN STOP: summary; you say implement}}
        PS -->|changes| GR
    end

    P0 --> TS[README: task README.md from the confirmed plan]
    TS --> BR[Branches: per repo, GitLab branch + draft MR, then local worktree; 2 or more repos: a VS Code workspace file]
    BR --> P2[Phase 2 - Code: owners split as the repo says, no tests, no checks]
    P2 --> CP{{USER CHECKPOINT - always stops}}
    CP -->|changes| P2
    CP -->|continue| P3[Phase 3 - Review: 3 fresh reviewers per scope - standard, requirement, cleanup - + cross-app check, auto-fix standard and cleanup findings, ask about requirement ones]
    P3 --> P4[Phase 4 - Tests: owners write unit + integration tests, run nothing]
    P4 --> P5[Phase 5 - Docs + task README + final summary]
    P5 --> P6

    subgraph P6["Phase 6 - Pre-merge"]
        M[merge the MR target branch] --> N[number check + renumber our files]
        N --> G[THE gate: gate runners per changed scope, one after the other]
        G -->|FAIL| F[owner fixes → re-gate that scope]
        F --> G
        G -->|PASS| D[one deployment plan for the task]
    end

    D --> DONE([ready to merge])
    DONE -->|you merge, then say done| CLEAN[check, show the list, you say yes, clean this device]
    AUTO[/auto mode/] -.->|no stops, commit and push each phase, draft MR for your review| DONE
    ASK[/you ask for a gate, any phase/] -.-> ON[gate runners, report only]
```

- Run `/ship-task setup` once per device. You map folders to tasks folders; it saves them in `~/.claude/settings.json`:

  ```json
  "env": { "NAPHATWX_SHIP_TASK_DIRS": "{\"default\":\"~/work/tasks\",\"~/personal\":\"~/personal/tasks\"}" }
  ```

  A repo inside `~/personal` gets its tasks in `~/personal/tasks/`; any other repo in `~/work/tasks/`. The longest matching folder wins; `default` is optional. Task folders sit outside every repo, so a task that spans repos has one home and one number sequence. No match → ship-task stops and asks you to run setup. Older tasks in a repo's `tasks/` are still found on resume.
- On `implement`, the task `README.md` is written first, from the confirmed plan. Then each repo in the plan gets a branch from its base branch (named in your `CLAUDE.md` / `AGENTS.md`, else you are asked), made on GitLab with a draft MR (you as assignee, delete source branch on), then fetched into a worktree. Every worktree of the task, from any repo, goes in one place: the parent folder of the current repo (`~/work/my-app` → `~/work/my-app-043-slug`, `~/work/my-api-043-slug`). All code work happens in those worktrees.
- A task with 2 or more repos also gets `<NNN>-<slug>.code-workspace` next to those worktrees. It opens every worktree and the task folder in one VS Code window. After Branches and at the checkpoint you see its path, the command to open it, and a `claude --add-dir` command for a session with every repo. A file that already exists is kept; only missing folders are added.
- Your three stops: the grilling questions, the plan stop (a summary of what will be built; say `implement` to go on), and the checkpoint after code. No plan mode.
- Auto mode: no stops. A decider sub-agent answers every question (marked `(auto)` in `decisions.md`), an unnamed base branch becomes the GitLab default branch, and each phase ends in one commit and push (`feat` → `fix` review fixes → `test` → `docs` → merge, renumber, gate fixes). The task folder is not committed. It still stops on a blocker: a step that fails more than 3 times, no GitLab MCP, a branch or worktree that already exists.
- Auto-answer: write `auto-answer` in the input or in a grill reply. You still answer the scope question; a decider sub-agent answers the rest and gives the final yes. Its answers are marked `(auto)` in the plan.
- The grill never asks what the project's rules already answer (guides, ADRs, existing code patterns). Those go in the plan as `(rule: <source>)`, and the plan stop lists them so you can overrule one.
- Spec verify checks the plan against the project's rules, not the requirements. The agent fixes what it finds; a decider sub-agent settles disputes.
- At the checkpoint you try the code first; the AI review comes next, then tests.
- The task's issue, MR and docs URLs are kept on the `Links:` line and written to `~/.claude/session-links/<session id>`, one `<label> <url>` per line, for your status line script to show.
- No build, lint or test runs before Phase 6, unless you ask for a gate.
- The main agent only orchestrates. App code is changed by owner sub-agents.
- How work is split across sub-agents (per app, per folder, one for all) is the repo's rule: the profile's `Agent split`, else the root guide, else one agent per role. Reviewers are always fresh agents, three per scope: `standard`, `requirement` and `cleanup`.

## Clean your device: `done`

1. Checks each repo: its MR is merged, no uncommitted or untracked files, every local commit is in the merged MR. A repo that fails is left alone, with the reason.
2. Shows the exact list and asks once, in auto mode too.
3. Saves reports (test results, deploy plans) into the task folder.
4. Removes what belongs to this task only:

| Item | Removed |
|---|---|
| Dev servers | those still listening on a port from the worktree |
| Docker | the worktree's containers, volumes, networks and the images it built |
| Worktree | the folder, with its caches and git-ignored files (`.env`); the list names them |
| Branch | the local branch |
| Workspace file | only when it holds nothing but this task's folders |

- Volumes hold local database data. They cannot be brought back.
- A docker project is this task's when it runs from the worktree and is named after its folder (`<folder>` or `<folder>-<hash>`). With any other name, its containers go and its volumes stay, shown as `KEPT`.
- Never touched: the task folder, main checkouts and their docker data, other tasks, the remote branch, shared caches (docker build cache, package caches).
- `scripts/cleanup.mjs` does the checks and the removing. `node scripts/cleanup.mjs --self-test` tests it.

## Project profile

The flow reads a `## Flow profile` section in the project's root `AGENTS.md` or `CLAUDE.md`: apps, guides, agent split, owner agents, gate commands, integration tests, numbered folders, docs paths. With no profile, it detects what it can, asks you for the rest, and offers to save it. See [references/profile.md](references/profile.md).

## Input → output

Input: `<what you want | task number [phase | readme | done] | (empty)>`

Output:

```
<tasks folder>/NNN-<slug>/
├── plan.md        always: status lines, Goal, Status, Accept (A#, new/changed/removed)
│                  when needed: Open questions, Rules check (open only), Edge cases (E#), Out of scope,
│                  Risks, Changes, Verify locally, Release & rollback
├── tasks.md       always: open tasks in full, done tasks cut to one line
├── decisions.md   always: D# by topic, [ADR], the last answer only
├── contracts.md   when needed: Data/API (links plan/ files)
├── research.md    when needed: facts checked, findings
├── log.md         when needed: dated history that git does not hold
└── README.md      from Phase 5 (or `/ship-task NNN readme`): the whole feature for people, standalone, no progress
```

- `plan.md` is the only file read on every resume. It links the others; they are read only when a step needs them.
- A bug fix with one cause gets one small `plan.md`: Goal (bug and cause), Status, Accept, Tasks.
- A file or section with nothing to say is left out. Order lives only in each task's `after:`.
- One fact lives in one place. A changed fact is replaced, with one line in `log.md`; no struck text, no history in the plan.
- A decision that changes an older one edits that D# in place; the new D# is one line, `D160 → see D158`.
- A change after `Phase: done` is a new task folder that cites the old one.
- Each owner agent gets its tasks plus the A#, D# and E# lines they cite, not the whole plan.
- Tasks cite the A#, D# and E# they cover, so review can check every requirement has code and a test.
- `## Status` is a snapshot, replaced at every phase end, so a new session picks up from `plan.md` alone.
- An older plan (no IDs, or everything in one `plan.md`) is moved to the new files only when you say yes.

Plus the code, tests and docs changes in each repo's task worktree. With 2 or more repos, also `<NNN>-<slug>.code-workspace` next to the worktrees. The branch and draft MR are made on GitLab; nothing is committed unless you ask, or you run in auto mode.
