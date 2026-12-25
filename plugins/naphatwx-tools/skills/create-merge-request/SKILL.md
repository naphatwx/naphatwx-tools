---
name: create-merge-request
description: Open a GitLab merge request for the current branch through the GitLab MCP, with the user as assignee and delete source branch always on. The target branch comes from the user's guide (CLAUDE.md / AGENTS.md), else the user is asked. Use when the user says "create an MR", "open a merge request" or "MR this branch". To rewrite an MR that already exists, use naphatwx-tools:update-merge-request.
argument-hint: "[target-branch]"
allowed-tools: Bash(git rev-parse:*) Bash(git remote get-url:*) Bash(git status:*) Bash(git log:*) Bash(git diff:*)
---

# Create Merge Request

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

`$ARGUMENTS` may name a target branch; anything else is extra context for the title and description.

## Prerequisite

- A GitLab MCP server (e.g. `gitlab-prod-mcp`). Use the one whose host matches the `origin` remote. Several match, or none → name the servers found and stop.
- No GitLab MCP → say so and stop. Never fall back to `glab`, `curl` or the GitLab API.

## Defaults

| Setting | Value |
|---|---|
| Source branch | The current branch |
| Target branch | See step 2 |
| Assignee | The user (`whoami` → `id`) |
| Delete source branch | Always on (`remove_source_branch: true`) |
| Draft, squash, reviewers, labels | Not set, unless the user asks |

## Steps

1. **Read the branch.** `git rev-parse --abbrev-ref HEAD`, `git remote get-url origin`, `git status --short`.
   - Get the project path and repo name from the remote URL.
   - `HEAD` is detached → stop and say why.
2. **Pick the target branch**, first match wins:
   1. A branch named in `$ARGUMENTS`.
   2. The branch the user's guides name for this repo: read the global and repo `CLAUDE.md` / `AGENTS.md` (e.g. a repo → base / MR target branch table).
   3. None found → ask the user which branch to target with AskUserQuestion (offer the project's default branch as one option). Wait for the answer.
   - Current branch is the target branch → stop and say why.
   - Check the remote: `git fetch origin <source> <target>` and compare `origin/<source>` with `HEAD`. Branch not on the remote, or local commits not pushed → stop and tell the user to push first. The fetch fails → give its error and stop; never report it as not pushed. Never push.
   - Uncommitted changes → mention they will not be in the MR, then go on.
3. **Check for an open MR.** `list_merge_requests` with `source_branch` and `state: opened`. One exists → give its URL and stop.
4. **Get the assignee.** `whoami` → `id`.
5. **Write the title and description** from `git log origin/<target>..HEAD` and `git diff --stat origin/<target>...HEAD`.
   - If commits or changed files point to a spec folder, read its spec for intent.
   - **Title**: conventional-commit style, one line.
   - **Description** (Markdown, sections as relevant): `## What`, `## Why`, `## Changes` (bullets by app/area), `## Scope` (In vs Out), `## Testing`. Link the spec folder if there is one.
6. **Create the MR** with `create_merge_request`: `project_id`, `source_branch`, `target_branch`, `title`, `description`, `assignee_ids: [<id>]`, `remove_source_branch: true`. No confirm step.
   - The call fails → give the error as it is, plus the title and description so the user can open it by hand.
7. **Report**: MR URL, `source → target`, where the target came from (argument, guide, or user), assignee, delete source branch on.

## Rules

- No absolute local paths, personal dev-sandbox names, or vendor lock-in names in the title or description. Use repo-relative paths.
- Describe only what the commits and diff show. Do not invent features.
- Never push, commit, or create a branch.
