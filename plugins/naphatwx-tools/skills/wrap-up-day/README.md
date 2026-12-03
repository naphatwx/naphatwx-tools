# wrap-up-day

Writes what you did in one day to `~/logs/<d>-<month>-<yyyy>.md` (e.g. `4-december-2026.md`), grouped by workspace.

## When to use it

- At the end of the day, to keep a log of what you did and what is still open.
- Say: "wrap up my day", "daily log for yesterday".

| You want | Use instead |
|----------|-------------|
| Weekly achievement items to paste | `naphatwx-tools:summarize-weekly-work` |
| Time and stats for one feature | `naphatwx-tools:retro` |

## How it works

```mermaid
graph TD
    IN["date: default today"] --> S["scripts/day.mjs"]
    S --> SE["Claude Code sessions of that day: prompts, minutes, skills"]
    S --> GL["git log of each session's repo: your commits and merges, all branches"]
    SE & GL --> WS[group by workspace: worktrees fold into their main repo]
    WS --> T["group into tasks, then time blocks: when → what, with commits"]
    T --> F["~/logs/4-december-2026.md"]
```

- Each task shows its time and its blocks: `09:20–09:39 (19m) what you did`. A table at the top shows time per task.
- Time counts only active minutes. A wait over 15 minutes before a prompt is a break. Parallel sessions count once.
- Running it again rewrites the file, but keeps a `## Notes` section you wrote yourself.
- Repos you committed to without a Claude Code session that day are not seen.
