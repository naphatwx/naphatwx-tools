---
name: get-mr-diffs
description: "Helper: fetch a GitLab merge request diff, local git first, else GitLab MCP. Called by naphatwx-tools:review-code, naphatwx-tools:generate-changelog, naphatwx-tools:update-merge-request and naphatwx-tools:deployment-plan. Not for direct use."
user-invocable: false
allowed-tools: Bash(git remote get-url:*)
---

# Get MR Diffs (shared helper)

The calling skill may add overrides (e.g. noise-file filters, or "never
exclude test files"). Apply them on top of this flow.

## Steps

### 1. Resolve project and IID

- Full URL (`https://<host>/<group>/<project>/-/merge_requests/<iid>`) → `project_id = <group>/<project>`, `merge_request_iid = <iid>`.
- `project!iid` (`my-group/my-project!123`, `456!123`) → split on `!`.
- Bare `iid` / `!iid` → `git remote get-url origin` to derive the project path.
- If either cannot be resolved, report what is missing and stop.

### 2. Fetch MR metadata (MCP)

Use the user's GitLab MCP server, whatever its name. If there are several:
1. The repo guide (`AGENTS.md`, `CLAUDE.md`) names one → use it.
2. The MR URL or `origin` has a host → use the server on that host. A server's
   name may not show its host: its info tool (e.g. `health_check`) does.
3. Still no match (e.g. `project!iid` outside a GitLab repo) → call
   `get_merge_request` on each server in turn and stop at the first that
   returns the MR. None returns it → report each server's error and stop.

Call `get_merge_request` (project_id + merge_request_iid). Note:

- `diff_refs.base_sha` and `diff_refs.head_sha`
- state, Draft status, source/target branch
- current title/description (metadata only — NOT a content source unless the
  calling skill explicitly says so)

If the fetch fails (bad URL, no access), report the error and stop — do not
guess another target.

### 3. Locate the repo locally

1. If `git remote get-url origin` matches the MR's project path → use the
   current repo.
2. Otherwise scan sibling folders of the current repo's parent directory and
   match each folder's `origin` URL. Do NOT search beyond that.

### 4. Get the diff — local first (preferred)

If the repo was found locally:

```bash
git -C <repo> cat-file -e <base_sha>^{commit} && git -C <repo> cat-file -e <head_sha>^{commit} \
  || git -C <repo> fetch origin                        # fetch only when a SHA is missing
git -C <repo> log --oneline <base_sha>..<head_sha>    # commits
git -C <repo> diff --stat <base_sha>..<head_sha>      # changed files
git -C <repo> diff <base_sha>..<head_sha> -- <paths>  # read specific areas
```

If a diff is too large to read inline, read it path by path — do NOT dump the
whole diff.

### 5. MCP fallback

Use only if the repo was not found locally, or fetch/SHAs fail:

- `get_merge_request_diffs` — pass `excluded_file_patterns` only
  if the calling skill asks for noise filtering.
- Still too large → `list_merge_request_changed_files`, then
  `get_merge_request_file_diff` on the files that matter.
- A file comes back with an empty `diff` and no error → GitLab left the diff out,
  mostly because the file is too large. It is not "no change", unless the entry
  shows a pure rename, a mode change or an empty file. Asking for that one file
  with `get_merge_request_file_diff` gives the same empty diff.
  - Read the file with `get_file_contents` at `head_sha`, and at `base_sha` when it
    is not new, and compare the two.
  - Binary, or the file can't be read in full → list the file as "diff not available".
    Never leave it out of the result.

## Rules

- Scope everything to `base_sha..head_sha` — NEVER the whole branch (the branch
  tip may be ahead of the MR head).
- If the GitLab MCP server is not authorized and the repo is not local, tell
  the user and ask them to paste the diff or changed-file list.
