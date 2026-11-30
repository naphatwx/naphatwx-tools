# ship-task

Carries one feature, bug fix or hotfix from idea to a merge-ready branch, in the same phases on every project.

## When to use it

- You start a feature, bug fix or hotfix and want a fixed flow: plan, code, your review, AI review, tests, docs, pre-merge gate.
- Needs Matt Pocock's `grilling` skill: `/plugin install mattpocock-skills@claude-plugins-official`.
- You want sub-agents to write the code, split the way the repo's rules say, and fresh sub-agents to review it.
- Run: `/ship-task add CSV export to the users page` (add `auto-answer` to skip the grill after scope), or `/ship-task 043` to resume task 043, or `/ship-task` for status.
- `/ship-task 043 summary` writes `tasks/043-slug/summary.md`: one file that explains the whole feature, with no progress, status or IDs. Only when you ask; no phase runs it.
- Slash only. The agent never starts it by itself.

| You want | Use instead |
|----------|-------------|
| A full HTML plan of a feature, no code | `design-feature` |
| Only the use cases and scenarios | `generate-use-case` |
| A review of a diff you already have | `review-code` |
| To try the scenarios by hand on the running app | `play-scenarios` |

## How it works

```mermaid
flowchart TD
    START([/ship-task]) --> SU[Setup: create tasks/ at the repo root]
    SU --> P0
    subgraph P0["Phase 1 - Plan (edits nothing but the plan)"]
        GR{{grilling: YOU answer, or auto-answer after scope}} --> DR[draft the tasks/NNN-slug/ files]
        DR --> VER[spec verify: plan vs project rules, agent fixes]
        VER --> PS{{PLAN STOP: summary; you say implement}}
        PS -->|changes| GR
    end

    P0 --> P2[Phase 2 - Code: owners split as the repo says, no tests, no checks]
    P2 --> CP{{USER CHECKPOINT - always stops}}
    CP -->|changes| P2
    CP -->|continue| P3[Phase 3 - Review: fresh reviewers + cross-app check, auto-fix repo-rule findings, ask about requirement ones]
    P3 --> P4[Phase 4 - Tests: owners write unit + integration tests, run nothing]
    P4 --> P5[Phase 5 - Docs + final summary]
    P5 --> P6

    subgraph P6["Phase 6 - Pre-merge"]
        M[merge the MR target branch] --> N[number check + renumber our files]
        N --> G[THE gate: gate runners per changed scope + changed integration tests]
        G -->|FAIL| F[owner fixes → re-gate that scope]
        F --> G
    end

    G -->|PASS| DONE([ready to merge])
    ASK[/you ask for a gate, any phase/] -.-> ON[gate runners, report only]
```

- Setup runs first, every time: it creates `tasks/` at the repo root when it is missing.
- Your three stops: the grilling questions, the plan stop (a summary of what will be built; say `implement` to go on), and the checkpoint after code. No plan mode.
- Auto-answer: write `auto-answer` in the input or in a grill reply. You still answer the scope question; a decider sub-agent answers the rest and gives the final yes. Its answers are marked `(auto)` in the plan.
- The grill never asks what the project's rules already answer (guides, ADRs, existing code patterns). Those go in the plan as `(rule: <source>)`, and the plan stop lists them so you can overrule one.
- Spec verify checks the plan against the project's rules, not the requirements. The agent fixes what it finds; a decider sub-agent settles disputes.
- At the checkpoint you try the code first; the AI review comes next, then tests.
- No build, lint or test runs before Phase 6, unless you ask for a gate.
- The main agent only orchestrates. App code is changed by owner sub-agents.
- How work is split across sub-agents (per app, per folder, one for all) is the repo's rule: the profile's `Agent split`, else the root guide, else one agent per role. Reviewers are always fresh agents.

## Project profile

The flow reads a `## Flow profile` section in the project's root `AGENTS.md` or `CLAUDE.md`: apps, guides, agent split, owner agents, gate commands, integration tests, numbered folders, docs paths. With no profile, it detects what it can, asks you for the rest, and offers to save it. See [references/profile.md](references/profile.md).

## Input → output

Input: `<what you want | task number [phase] | (empty)>`

Output:

```
tasks/NNN-<slug>/
├── plan.md        always: status lines, Goal, Status, Accept (A#, new/changed/removed)
│                  when needed: Open questions, Rules check (open only), Edge cases (E#), Out of scope,
│                  Risks, Changes, Verify locally, Release & rollback
├── tasks.md       always: open tasks in full, done tasks cut to one line
├── decisions.md   always: D# by topic, [ADR], the last answer only
├── contracts.md   when needed: Data/API (links plan/ files)
├── research.md    when needed: facts checked, findings
├── log.md         when needed: dated history that git does not hold
└── summary.md     only on `/ship-task NNN summary`: the whole feature, no progress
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

Plus the code, tests and docs changes on the working branch. Nothing is committed unless you ask.

## Files in the skill folder

| Path | What |
|------|------|
| [SKILL.md](SKILL.md) | The agent's instructions: phases, Phase 2, the checkpoint and Phase 4, hard rules |
| [references/profile.md](references/profile.md) | The project profile and how to detect it |
| [references/roles.md](references/roles.md) | Prompts for owner, reviewer, spec verifier, gate runner, decider |
| [references/plan.md](references/plan.md) | Phase 1: number, explore, grilling and auto-answer, draft, spec verify, plan stop |
| [assets/plan-template.md](assets/plan-template.md) | The full shape of `plan.md` |
| `assets/tasks-template.md`, `decisions-template.md`, `contracts-template.md`, `research-template.md` | The other task files |
| [assets/plan-template-fix.md](assets/plan-template-fix.md) | The small shape, for a bug fix with one cause |
| [references/review-docs.md](references/review-docs.md) | Phases 3 and 5 |
| [references/pre-merge.md](references/pre-merge.md) | Phase 6 and gates on request |
| [references/summary.md](references/summary.md), [assets/summary-template.md](assets/summary-template.md) | `summary`: the feature summary file |

## Related skills

- `grilling` (mattpocock-skills): the Phase 1 questions.
- `generate-use-case`, `design-feature`: can take the task folder as input.
- `review-code`: reviewers may use it for the diff.
- `play-scenarios`: try the code by hand at the checkpoint.
