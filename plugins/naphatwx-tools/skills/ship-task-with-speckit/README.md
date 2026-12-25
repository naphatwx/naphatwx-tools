# ship-task-with-speckit

The `naphatwx-tools:ship-task` phases, with [Spec Kit](https://github.com/github/spec-kit) writing the plan and the code. One flow for features, bug fixes and hotfixes.

## When to use it

- You want Spec Kit's spec → plan → tasks → implement flow, but with ship-task's stops, review and pre-merge gate.
- Needs the `specify` CLI and Spec Kit core in the repo: run `/ship-task-with-speckit setup` once per repo.
- Run: `/ship-task-with-speckit add CSV export to the users page` (add `auto-answer` to let a decider answer the clarify questions after scope), `/ship-task-with-speckit 043` to resume task 043, or `/ship-task-with-speckit` for status. `/ship-task-with-speckit 043 readme` re-writes the task's `README.md`.
- After the MR is merged, `/ship-task-with-speckit 043 done` cleans your device: worktrees, local branches, docker containers and volumes. It checks first and asks once. See [ship-task](../ship-task/README.md#clean-your-device-done). The task folder goes with the worktree (it is in the merged branch); reports are saved to `<NNN>-<slug>-reports/` next to the worktrees.
- Add `auto mode` (`/ship-task-with-speckit auto mode add CSV export`) to run every phase with no stop and no question: it commits and pushes each phase to the task branch and leaves the draft MR for you to review.
- Slash only. The agent never starts it by itself.

| You want | Use instead |
|----------|-------------|
| The same phases without Spec Kit | `naphatwx-tools:ship-task` |
| A full HTML plan of a feature, no code | `naphatwx-tools:design-feature` |
| A review of a diff you already have | `naphatwx-tools:review-code` |

## How it works

```mermaid
flowchart TD
    START([/ship-task-with-speckit]) --> CHK{.specify/ in the repo?}
    CHK -->|no| SET[run: /ship-task-with-speckit setup]
    CHK -->|yes| P0
    subgraph P0["Phase 1 - Plan (edits nothing but the plan)"]
        EX[explore: code map + rules that apply] --> SP[speckit specify]
        SP --> CL{{speckit clarify rounds: YOU answer, or auto-answer after scope}}
        CL --> PL[speckit plan]
        PL --> TK[speckit tasks: test tasks, app tags]
        TK --> AN[speckit analyze + fresh spec verifiers, agent fixes]
        AN --> PS{{PLAN STOP: summary; you say implement}}
        PS -->|changes| CL
    end

    P0 --> TS[README: task README.md from the confirmed plan]
    TS --> BR[Branches: per repo, GitLab branch + draft MR, then local worktree; task folder moves in; 2 or more repos: a VS Code workspace file]
    BR --> P2[Phase 2 - Code: owners run speckit implement, no tests, no checks]
    P2 --> CP{{USER CHECKPOINT - always stops}}
    CP -->|changes| P2
    CP -->|continue| P3[Phase 3 - Review: speckit converge + 3 fresh reviewers per scope - standard, requirement, cleanup - + cross-app check; auto-fix standard and cleanup findings, ask about requirement ones]
    P3 --> P4[Phase 4 - Tests: owners run speckit implement on test tasks, run nothing]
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
```

- `setup` installs the `specify` CLI if you agree, and runs `specify init --here --force --integration <your tool>` on a clean tree: Spec Kit core only, no extensions. It then offers a constitution and a flow profile.
- Your three stops: the clarify questions, the plan stop, and the checkpoint after code. No plan mode.
- Auto mode: no stops. A decider sub-agent answers every question (marked `(auto)`), an unnamed base branch becomes the GitLab default branch, and each phase ends in one commit and push (`feat` with the `specs/NNN-slug/` folder → `fix` review fixes → `test` → `docs` → merge, renumber, gate fixes). It still stops on a blocker: a step that fails more than 3 times, no GitLab MCP, a branch or worktree that already exists, a Constitution Check only a rule change would fix.
- Every worktree of the task, from any repo, goes in one place: the parent folder of the current repo (`~/work/my-app` → `~/work/my-app-043-slug`, `~/work/my-api-043-slug`).
- A task with 2 or more repos also gets `<NNN>-<slug>.code-workspace` next to those worktrees. It opens every worktree in one VS Code window; the task folder is inside the first one. After Branches and at the checkpoint you see its path, the command to open it, and a `claude --add-dir` command for a session with every repo. A file that already exists is kept; only missing folders are added.
- Clarify questions that the project's rules already answer are answered for you, with the source, and listed at the plan stop so you can overrule one.
- Spec Kit's test-first order is not used: code comes in Phase 2, review in Phase 3, tests in Phase 4, after you try the code.
- The task's issue, MR and docs URLs are kept on the `Links:` line and written to `~/.claude/session-links/<session id>`, one `<label> <url>` per line, for your status line script to show.
- No build, lint or test runs before Phase 6, unless you ask for a gate.
- How work is split across sub-agents (per app, per folder, one for all) is the repo's rule: the profile's `Agent split`, else the root guide, else one agent per role. Reviewers are always fresh agents, three per scope: `standard`, `requirement` and `cleanup`.

## Input → output

Input: `<setup | what you want | task number [phase | readme | done] | (empty)>`

Output:

```
specs/NNN-<slug>/
├── status.md      always: status lines and the Status snapshot, read on every resume
├── spec.md        Spec Kit: user stories, FR-###, SC-###, edge cases, Clarifications
├── plan.md        Spec Kit: technical context, Constitution Check, structure
├── research.md    Spec Kit, when needed: decisions with rationale and alternatives
├── data-model.md  Spec Kit, when needed
├── contracts/     Spec Kit, when needed
├── quickstart.md  Spec Kit: the steps you run at the checkpoint
├── tasks.md       Spec Kit: tasks with [app] and [TEST] tags, citing FR/SC ids
├── log.md         dated history that git does not hold
└── README.md      from Phase 5: the whole feature for people, standalone, no progress
```

Plus the code, tests and docs changes on the working branch. With 2 or more repos, also `<NNN>-<slug>.code-workspace` next to the worktrees. Nothing is committed unless you ask, or you run in auto mode.
