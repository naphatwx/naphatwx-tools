# retro

A personal retro for one finished feature, made for `naphatwx-tools:ship-task`. It reads the task folder, your git log and your past Claude Code sessions, shows which ship-task phase took the longest, and gives your working stats with 3 things to improve.

## When to use it

- You just finished a feature and want to see where the time went.
- `ship-task` reaches `Phase: done` and prints `Retro: /naphatwx-tools:retro <NNN>`.
- Say: "retro 043", "retro feat/schedule-import", "how did I do on this branch".

| You want | Use instead |
|----------|-------------|
| Weekly achievement items | `naphatwx-tools:summarize-weekly-work` |

## How it works

```mermaid
graph TD
    IN["task number, branch or date range"] --> T["task folder NNN-slug: plan.md lines 1-3, log.md"]
    T --> G["git log base..branch per repo: commits, lines"]
    T --> S["scripts/sessions.mjs: prompts, minutes, skills, errors"]
    S --> M{"plan.md 'Phase:' edits found?"}
    M -->|"yes (task)"| PM[minutes per ship-task phase from the status line]
    M -->|"no (branch, range)"| PL[Claude labels each prompt with a ship-task phase]
    G & PM & PL --> C[compute stats]
    C --> Q[ask: how did it feel?]
    Q --> H["compare with ~/.claude/naphatwx-retro/history.jsonl, then append"]
    H --> R["HTML page: phase bars, by day, time blocks per phase, stats vs your average, why it took long, working issues, 3 things to try"]
```

- Phases: Plan, Code, Checkpoint, Review, Tests, Docs, Pre-merge. For a ship-task task, each minute goes to the phase in the `plan.md` status line at that moment, so no guessing.
- Active time skips a wait over 15 minutes before your prompt (a break). Sub-agent runs up to 60 minutes count as work.
- Run it from the repo or worktree of the feature. A merged branch that is gone: give a date range.
- History stays on your machine, in `~/.claude/naphatwx-retro/history.jsonl`. After 2 retros you get "vs your average".

## Output

Task: `<task folder>/retro/retro.html` (`tasks/NNN-slug/` or Spec Kit `specs/NNN-slug/`). Branch or date range: `~/.claude/naphatwx-retro/<date>-<repo>-<branch>.html`. Plus a short chat reply. Example page: `theme/gallery/examples/retro.html` (built from `theme/gallery/data/retro.json`).

## Stats and why

Picked from the SPACE model (Forsgren, Storey et al.) and DORA, at the level of one person:

| Stat | Why it helps |
|---|---|
| Lead time, flow ratio | how much of the calendar time was real work vs waiting |
| Phase split | a long Checkpoint or Review often means the plan missed cases |
| Back steps, checkpoint rounds | each loop back to Code or Plan is rework you can plan away |
| Deep blocks, context switches | focus time is the main personal flow signal |
| Batch size | small commits are easier to review and less risky |
| Rework | fix and revert commits, files changed again and again |
| AI back-and-forth | many corrections mean the prompt or plan was unclear |
| How it felt | well-being is one of the SPACE dimensions; numbers miss it |

Use them to compare you with your past self, never with others or as a score.

Sources: [The SPACE of developer productivity](https://queue.acm.org/detail.cfm?id=3454124), [Thoughtworks Radar: coding throughput](https://www.thoughtworks.com/radar/techniques/coding-throughput-as-a-measure-of-productivity), [DX: measuring AI impact](https://getdx.com/blog/how-to-measure-ai-impact-engineering-team/).

## Test the script

```bash
node scripts/sessions.mjs --self-test
```
