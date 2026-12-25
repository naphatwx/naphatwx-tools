---
name: review-code
description: Review only the changed lines of staged changes, files, a branch against its base (commits, uncommitted and new files) or a GitLab merge request, against the repo's guidelines and, when a task folder is given, its plan. Fixes standard findings (bugs, guide rules) and cleanup findings (code the repo already has, repeated, dead or over-built code) right away, and asks about requirement findings. Also re-reviews the fixes of an earlier review. Use when the user says "review my staged changes", "review this branch", "review this MR", "clean up my changes" or "re-review the fixes". Never edits code for an MR link or when told "report only". Fetching the diff alone is naphatwx-tools:get-mr-diffs.
argument-hint: "[staged | branch [base] | <merge-request-url> | file paths...] [re-review] [report only] [task number | task folder]"
allowed-tools: Skill, Read, Write, Glob, Grep, Bash(git diff:*), Bash(git log:*), Bash(git remote:*), Bash(git branch:*), Bash(git fetch:*), Bash(git status:*), Bash(git merge-base:*), Bash(git ls-files:*), Bash(git -C:*)
---

# Code Review Agent

Review **the changes only** against the project's guides and, when the review
belongs to a task, the task's plan.

Every finding belongs to one group:

| Group | What it covers | Who settles it |
|-------|----------------|----------------|
| `standard` | How the code is written: a bug, a security or performance problem, a broken guide rule | Fixed without asking (step 9) |
| `requirement` | What the code does: it differs from the plan, or a business rule looks wrong or missing | The user |
| `cleanup` | Code that works but should be smaller or reuse what exists | Fixed without asking (step 9) |

Steps 1-8 edit no code. Run no build, lint, typecheck or test at any step.

<!-- other-tools:start (synced from theme/other-tools.md, do not edit here) -->
**Not in Claude Code** (Codex, Antigravity CLI, Kiro)? Read this skill, and every file it points to, this way:

- `ARGUMENTS` placeholder not filled in → it is the text the user gave with this request, or empty when there is none.
- `CLAUDE_SKILL_DIR` placeholder not filled in → it is the folder that holds this `SKILL.md`. Put in its full path before you run a command or pass the path on.
- `<plugin>:<name>` is the `<name>` skill, and the Skill tool is your own way to run a skill. No such way → read `<name>/SKILL.md` in the folder next to this skill's folder and follow it. Not there → tell the user which skill to install, and stop if the step needs it.
- AskUserQuestion is your own tool for asking the user. None → ask in chat and wait for the answer.
- `Explore` is a read-only search sub-agent, `general-purpose` one that can use every tool. You can't start a sub-agent, or you are one → do its work yourself with the same prompt, one after the other, and say so in the reply. SendMessage can't reach a sub-agent → start a new one with the same brief.
- The sandbox blocks the network, a browser or a folder → ask the user to allow it. Never report the block as a result of the work.
<!-- other-tools:end -->

## Golden Rule — Diff Scope

- Review **only lines this change adds or modifies** (`+` lines) and the direct
  effect of lines it removes (`-` lines).
- Unchanged (context) lines are **background for understanding only** — never a
  finding source.
- A pre-existing problem is reportable **only** when the change makes it worse
  or newly reachable. Label it `[pre-existing]` and tie it to the changed line
  that triggers it.
- If a finding cannot be anchored to a changed line, **drop it**. Fewer
  in-scope findings beat a long list padded with unchanged code.
- One exception: planned work the change leaves out has no changed line. Anchor
  it to the plan line instead (step 5).

## User Input

```text
$ARGUMENTS
```

## Workflow

### 1. Determine Review Target

The input may also name these. Use them as given:
- **Worktree**: run every git command there (`git -C <worktree>`) and read the
  files there. None → the current folder.
- **Folders**: review only changes under them. Another reviewer covers the rest.
- **Scope name**: used in the report and the file name.
- **Guides**: files to load in step 3.
- **Group**: `standard`, `requirement` or `cleanup`. Review that group only and
  leave the other two to their own reviewers. None → all three.
- **Report only**: skip step 9.

**A. Staged changes** — `$ARGUMENTS` is empty or contains "staged":
- Run `git diff --cached`.
- If the diff is empty → do NOT review. Tell the user there are no staged
  changes and to stage files first (`git add`), then stop.

**B. GitLab merge request** — `$ARGUMENTS` contains an MR URL like
`https://<host>/<group>/<project>/-/merge_requests/<iid>`:
- Run `naphatwx-tools:get-mr-diffs` with the Skill tool, with the MR URL. Keep test files in the diff.

**C. Files / directories** — `$ARGUMENTS` contains file paths or directory
names:
- Still diff-scoped: use the pending changes for those paths
  (`git diff --cached -- <paths>`, else `git diff HEAD -- <paths>`).
- Only if those paths have no pending changes, review the files whole — and say
  so in the output header (`Scope: whole file (no pending changes)`).

**D. Branch** — `$ARGUMENTS` contains "branch" or names a base branch or commit.
Folders given with it are its folders, not target C:
- **Base**: the one in the input, else `Target:` in the task's `plan.md` or
  `status.md`, else the base branch the repo's guides name, else ask. Never
  assume `main`, `master` or `dev`. The base is a branch with a remote copy →
  `git fetch origin <base>`, then use `origin/<base>`. The fetch fails → use the
  `origin/<base>` already here and say in the report that it may be old.
- `<merge-base>` = `git merge-base <base> HEAD`.
- The change is `git diff <merge-base> -- <folders>`: commits, staged and
  unstaged edits in one diff, with line numbers of the files on disk.
- Plus new files git does not track yet, which no diff shows:
  `git ls-files --others --exclude-standard -- <folders>`. Every line of one is
  an added line. Skip saved reviews (`review-code/`) and the task folder.
- Both empty → say there is nothing to review, then stop.

**Re-review** — `$ARGUMENTS` contains "re-review", with any target above:
- Take the earlier findings from the input (pasted, or a report path), else from
  the newest saved round of the same target (step 8). None → ask for them.
- Check each earlier finding against the code now: `Fixed` or `Not fixed`.
- Look for new problems only in the changed lines that fix those findings. The
  rest was reviewed already.

### 2. Build the Changed-Lines Map (required before reviewing)

1. Get exact changed line numbers with zero context:
   - Staged: `git diff --cached -U0`
   - Branch: `git diff -U0 <merge-base> -- <folders>`, plus the untracked files
   - MR: `git -C <repo> diff -U0 <base_sha>..<head_sha>`
   - MCP fallback: read the hunk headers (`@@ -a,b +c,d @@`) of the returned
     diffs.
2. From each hunk header, record per file:
   - **Added / changed lines** — new-side numbers `c` .. `c+d-1` → the
     reviewable set.
   - **Removed lines** — old-side numbers, so you know what the change deletes.
3. Keep this map. Every finding's `file:line` must fall inside the
   added/changed set of that file.

Read wider context (the full file, or a `-U20` diff) **only** to judge a
changed line — not to hunt for issues elsewhere.

Exception: the cleanup search (step 6) reads the rest of the repo to find code the
change could reuse. The finding still anchors to the changed line.

### 3. Load Guidelines and the Plan

Guides the input names come first, then the list below.

Default (staged, files, a branch, or an MR of the repo currently checked out — compare
the MR project path with `git remote get-url origin`):

1. `CONTRIBUTING.md`, `AGENTS.md` and `CLAUDE.md` (root level)
2. The same files inside the affected app or module directory
3. Only the `docs/` files that the guidelines above explicitly reference —
   do not scan the whole `docs/` folder.

Rare case — the MR belongs to a different repo than the local checkout:
- Fetch `CONTRIBUTING.md`, `AGENTS.md` and `CLAUDE.md` from the MR's repo via
  `get_file_contents` (ref = the MR target branch).

**The plan.** Find the task folder now, as step 8 says. A task → read the ones
that exist: `spec.md`, `plan.md`, `tasks.md`, `decisions.md`, `contracts.md` or
`contracts/`. No task → skip the plan checks.
Every group reads the plan: it also tells a bug from planned behavior, and dead
code from code a later task will use.

### 4. Standard Checks

Group `standard`. For each changed hunk, ask in order:

1. What does this hunk change?
2. Does the new code work (logic, edge cases, error paths)?
3. Does it break something that used to work (removed lines, changed
   signature, changed default, callers)?
4. Does it violate the loaded guidelines?

Check the changed lines for:

#### Code Style
- Naming conventions (variables, functions, files)
- Code organization and structure
- Proper use of language idioms
- Formatting consistency

#### Bugs & Logic Errors
- Null/undefined handling
- Edge cases not covered
- Race conditions
- Resource leaks
- Error handling gaps

#### Security
- Input validation
- SQL injection risks
- XSS vulnerabilities
- Sensitive data exposure
- Authentication/authorization issues
- OWASP Top 10 vulnerabilities

#### Performance
- N+1 queries
- Unnecessary computations
- Memory leaks
- Inefficient algorithms
- Missing indexes (for database changes)

#### Best Practices
- Test coverage considerations
- Documentation needs

#### Ripple Effects of the Change
- Callers of a changed function, signature, or return type
- Removed or renamed code still referenced elsewhere (`grep` the old name)
- Changed defaults, config keys, or migrations

### 5. Requirement Checks

Group `requirement`. With no task, report only a business rule that looks wrong
or missing in the changed lines. With a task, the plan is what the user agreed
to, so a difference is theirs to settle: report it, and never call the plan wrong.

1. **Every target**: changed code that does something other than an acceptance
   line, edge case, decision or contract says → a `requirement` finding on the
   changed line. Quote the plan line.
2. **Branch target only**: a task, acceptance line or edge case for the reviewed
   folders with no code behind it → a `requirement` finding on the plan line.
   Staged changes, files and MRs may hold only part of the task, so never report
   missing work there.
3. Open `[TEST]`, docs and release tasks are later steps, not missing work.

### 6. Cleanup Checks

Group `cleanup`. AI-written code often builds again what the repo already has,
so search before you judge.

1. **List what the change adds**: new functions, methods, components, hooks,
   classes, types, constants, regexes, SQL queries, styles, dependencies, and any
   added block of 5+ lines of logic.
2. **Search the whole repo for an existing equivalent** of each one, also outside
   the reviewed folders (shared packages, other apps):
   - The same or a similar name (synonyms too: `format`/`render`,
     `get`/`fetch`/`load`, `is`/`has`/`check`).
   - Key lines of its body (a distinctive call, literal, regex or query).
   - Shared places first: `utils/`, `helpers/`, `lib/`, `common/`, `shared/`,
     `packages/`, `components/`, `hooks/`, `services/`, `constants/`, `types/`.
3. **Report** each of these on the changed line, with its tag:
   - `reuse`: the repo already has it → name it (`path:line`) and show the call
     that replaces the new code. MEDIUM. Differs by a value or two → add a
     parameter to the existing one, LOW.
   - `merge`: the same logic, markup or style written twice or more in the
     change → one shared version, with its name and place. MEDIUM.
   - `native`: the language, the framework or an installed dependency already
     does it. MEDIUM.
   - `delete`: added code nothing uses, or old code this change left with no
     caller. Grep for callers first. Old code: anchor it to the changed line that
     dropped the call. MEDIUM.
   - `inline`: an abstraction, option or config with one use and no reason in
     the plan or the guides. LOW.
   - `split`: one function doing several unrelated jobs. Split by job, never by
     line count. LOW.

A cleanup keeps the behavior the same, because nobody is asked before it is made.
Read the existing code before you name it, and compare edge cases: empty, zero,
negative, rounding, error handling.
- It gives a different result → not a cleanup. Leave it out, or report a
  `requirement` finding when the two should clearly agree.
- It needs a larger rewrite of code this change did not add → a `requirement`
  finding, so the user can decide.
- Never remove input validation, error handling, security or accessibility code
  as cleanup.

Do not report: code that only looks alike but means something else, code an open
task will use, an entry point a framework calls by name, a public API, test
fixtures, generated code, or a 1-3 line idiom. A business rule or formula written
twice is not an idiom, even on one line: the two copies must change together.

### 7. Scope Check (required before printing)

Walk the draft findings and, for each one:

1. Confirm its `file:line` is in that file's added/changed set from step 2.
2. Confirm the quoted code is text this change actually introduced.
3. If either fails → **delete the finding**, unless the Golden Rule allows it
   as `[pre-existing]` or as missing planned work.

Report the count in the output (`Findings dropped as out-of-scope: <n>`).

### 8. Report and Save

#### Output Format

**Files Reviewed**: [list of files]
**Scope**: [changed lines only | whole file (no pending changes)] [· scope name or folders]
**Base**: [base branch and merge-base commit; branch target only]
**Changed Lines**: [`file:1-20, 45` per file]
**Language / Framework**: [detected language and framework]
**Plan**: [task folder | none]
**Group**: [the one group reviewed; only when the input names one]

##### Earlier Findings
[Re-review only: each earlier finding with its number, `Fixed` or `Not fixed`, and the file:line that shows it]

##### Findings
[Numbered 1, 2, 3 … across the whole report, most severe first. A re-review goes on from the last earlier number, so no number means two findings. None → "No findings."]

---

**Review Result: [PASS | FAIL]**
**Findings dropped as out-of-scope: [n]**

- PASS: no CRITICAL finding, and in a re-review no earlier CRITICAL one left `Not fixed`
- FAIL: any of those

No praise and no summary of the diff: the reader acts on the findings.

Every finding uses this shape:

```text
1. [SEVERITY] [group] file:line — <what is wrong>
   Changed line: <the + line from the diff>
   Why: <impact>
   Fix: <the exact change>
```

Which group, when two fit:
- Code that breaks the plan by a plain coding mistake (an inverted condition) is
  a bug: `standard`.
- A loaded guide rule requires the reuse → `standard`, CRITICAL.
- One problem gets one finding. When the input names a group and you are not sure
  the problem is yours, report it: a repeat is merged later, a gap is lost.

A `requirement` finding adds the plan line, when there is a plan. For missing
work it replaces `Changed line:`, and the finding's `file:line` is the plan's:

```text
   Plan: <file:line and the line itself>
```

A cleanup finding starts its text with the tag (`reuse: ...`). A `reuse` or
`merge` finding, or a guide rule about reuse, also names what to reuse:

```text
   Reuse: <existing path:line and symbol> | <new shared name + where it lives>
```

For an MR review, use line numbers from the MR head so findings map to the MR
diff.

#### Save the Review

Always save a copy of the report:

1. **Pick the folder**: find the task folder as `${CLAUDE_SKILL_DIR}/../ship-task/references/task-folder.md` says. A task number or
   task folder path in `$ARGUMENTS` names the task; it is not a file to review.
   - The input names an output folder → write there, and do not ask for a task.
   - A task → `<task folder>/review-code/`.
   - No task → `review-code/` at the repo root.
   - Create the folder if it does not exist.
2. **File naming** — always include the round number:
   - MR review: `review-mr-<iid>-round-<n>.md` (e.g., `review-mr-1325-round-1.md`)
   - Staged/file review: `review-<target>-round-<n>.md` (e.g.,
     `review-staged-round-1.md`)
   - Branch review: `review-branch-<scope>-round-<n>.md`, `<scope>` being the
     scope name, else the folders with `/` as `-`, else `all`. Reviewers of other
     scopes save at the same time, so the scope keeps their files apart.
   - The input names a group → add it before the round:
     `review-branch-<scope>-<group>-round-<n>.md`.
   - A re-review is the next round of the same name.
   - `<n>` starts at 1. Never overwrite: use the next unused round number.
3. Still print the report in the chat response as usual; the file is an
   extra copy.

### 9. Fix and Ask

Skip this step for an MR target, when the input says "report only", and when
there are no findings.

1. **Fix every `standard` and `cleanup` finding**, and every earlier one of those
   groups still `Not fixed`, in the working tree. Do not ask first.
   - Make the smallest edit that settles the finding, and update every caller it
     touches. Change nothing else.
   - Leave code an open `requirement` finding covers: the answer may change it.
     Fix it after the answer.
   - A fix turns out to change behavior beyond the finding, or needs a larger
     rewrite → do not make it. Ask about it with the requirement findings.
   - Leave the edits unstaged, and never stage, commit or stash. The user sees the
     fixes apart from their own staged change.
2. **Read your own edits once** (`git diff`): each one settles its finding, nothing
   still uses a name you removed, and no import is missing or unused.
3. **Add to the reply**, after the report:
   - `Fixed`: finding number, file, what changed.
   - `Not fixed`: finding number and why.
   - `Not run`: say that no build or test ran on the fixes.
   - `Your decision`: each `requirement` finding by number, with what the plan
     says, what the code does and the fix you suggest. The user picks: fix it,
     change the plan, or keep it as is. End the turn and wait. Edit nothing for
     them before the answer.

The report keeps its result from before the fixes.

## Review Severity Levels

- **CRITICAL**: Security vulnerabilities, data loss risks, breaking changes, violations of project guidelines (AGENTS.md, CONTRIBUTING.md, or any loaded docs) except format-only rules, and bugs that make the main path do the wrong thing (inverted condition, wrong result, wrong data saved)
- **HIGH**: Bugs on an edge path, missing error handling, planned behavior that is missing or different
- **MEDIUM**: Performance issues, cleanup that removes repeated code, minor inconsistencies
- **LOW**: Style improvements, small cleanups, and broken format-only guide rules: what a formatter fixes without changing the code's meaning (line length, spacing, quotes, import order)

## Out of Scope — Never Report

- "Missing" features, tests, or docs unrelated to what changed. Planned work is not
  unrelated (step 5).
- Rewrites of whole files or modules the change only touched lightly.

## Special Rules by Language

### Go
- Check error handling with proper wrapping
- Verify transaction and resource cleanup (`defer`)
- Check for goroutine leaks
- Verify proper use of interfaces and struct embedding

### TypeScript / JavaScript
- Check strict mode compliance (TypeScript)
- Verify async/await and Promise error handling
- Check for type safety (avoid `any`)
- Verify proper use of framework patterns (e.g., React hooks, Next.js conventions)

### Python
- Check for proper exception handling
- Verify use of type hints
- Check for resource management (`with` statements)
- Follow PEP 8 conventions

