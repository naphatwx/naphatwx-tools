# review-code

Reviews only the changed lines of staged changes, files, a branch or a GitLab merge request against the repo's guidelines and the task's plan. Reports only, never edits code.

## When to use it

- You staged changes and want a review before you commit.
- You want a review of a GitLab MR, scoped to what the MR changes.
- You want pending changes in some files or folders reviewed.
- You want a whole branch reviewed against its base, with uncommitted and new files.
- You fixed the findings of a review and want only the fixes checked.
- Say: "review my staged changes", "review this MR", "review src/auth", "review this branch against main for task 043", "re-review the fixes".

| You want | Use instead |
|----------|-------------|
| Just the MR diff, no review | `naphatwx-tools:get-mr-diffs` |
| A copy-paste changelog of the MR | `naphatwx-tools:generate-changelog` |
| A new MR title and description | `naphatwx-tools:update-merge-request` |
| To commit the staged changes | `naphatwx-tools:commit-staged-changes` |

## How it works

Pick the target, then review changed lines only.

```mermaid
graph TD
    A[arguments] --> B{target}
    B -->|empty or staged| S[git diff --cached]
    S -->|empty| X[tell the user to git add, stop]
    B -->|MR URL| M[get-mr-diffs, test files kept]
    B -->|branch| D["git diff merge-base + untracked files, in the given worktree and folders"]
    B -->|file or folder paths| F["git diff --cached -- paths, else git diff HEAD -- paths"]
    F -->|no pending changes| W[review the whole file, say so in the header]
    S --> C[changed-lines map from the -U0 hunk headers]
    M --> C
    F --> C
    D --> C
    C --> G[load guidelines: CONTRIBUTING.md, AGENTS.md, CLAUDE.md, root + module, referenced docs/ + the task plan]
    G --> R[review each hunk: what changed, works?, breaks callers?, breaks guidelines?, re-builds or repeats code?]
    R --> PL["task found: compare with the plan; branch target also lists missing work"]
    PL --> K[scope check: drop findings not on a changed line, except missing planned work]
    K --> O[print report: PASS or FAIL]
    O --> P{"task folder or number given, or run inside one?"}
    P -->|no| A2["ask which task"]
    P -->|yes| Q["save a copy to task-folder/review-code/"]
    A2 -->|No task| R["save a copy to review-code/ at the repo root"]
    A2 -->|number| Q
    P -->|no| N[skip]
```

Where the guidelines come from:

```mermaid
graph LR
    A{MR repo = local checkout?} -->|yes, or staged / files| L["read local CONTRIBUTING.md, AGENTS.md, CLAUDE.md (root, then app or module) + docs/ they reference"]
    A -->|no, a different repo| R["get_file_contents for the same files, ref = MR target branch"]
```

Rules the diagrams don't show:

- Every finding's `file:line` must be in the changed-lines map, or it is dropped. Planned work with no code (branch target only) points to the plan line instead.
- Each finding has a type. `standard`: how the code is written, safe to fix without asking. `requirement`: what the code does, the user decides.
- Severity: CRITICAL, HIGH, MEDIUM or LOW.
- A re-review marks each earlier finding `Fixed` or `Not fixed`, and looks for new problems only in the fixes.
- A pre-existing problem counts only when the change makes it worse or newly reachable. It gets a `[pre-existing]` label.
- Reuse check: each new function, component, constant or logic block is searched for in the repo (`utils/`, `components/`, `hooks/` and the like first). A re-built one or a repeat inside the change is a MEDIUM finding that names what to reuse.
- Breaking a loaded guideline is CRITICAL. Any CRITICAL finding means FAIL.
- MR findings use line numbers from the MR head.

## Input → output

Input: `[staged | branch [base] | <merge-request-url> | file paths...] [re-review] [task number | task folder]`. Empty means staged. A caller can also name a worktree, folders, a scope name, guides and an output folder.

Output: a chat reply with the review. Header (files, scope, base, changed lines, language, plan), the earlier findings on a re-review, one numbered list of findings, `Review Result: PASS | FAIL` and `Findings dropped as out-of-scope: <n>`.

A copy is always saved: in the task folder when you give a `ship-task` / `ship-task-with-speckit` task folder or number, or run it from inside one; otherwise it asks which task, and "No task" saves it at the repo root.

```
<task folder or repo root>/review-code/
├── review-mr-<iid>-round-<n>.md        MR review
├── review-branch-<scope>-round-<n>.md  branch review
└── review-<target>-round-<n>.md        staged or file review, e.g. review-staged-round-1.md
```

`<n>` starts at 1 and never overwrites: each run takes the next free number.
