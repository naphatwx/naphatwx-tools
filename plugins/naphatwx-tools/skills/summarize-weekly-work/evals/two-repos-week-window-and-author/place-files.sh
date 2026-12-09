#!/usr/bin/env bash
set -eu
# Builds fixture git repos in the current folder. Times are noon so the week window holds in any time zone.
n=0
c() { # <repo> <YYYY-MM-DD> <me|other> <subject>
  local who=Pluto mail=pluto@example.com
  [ "$3" = other ] && who=Mars mail=mars@example.com
  n=$((n+1)); mkdir -p "$1/src"; echo "$4" > "$1/src/change-$n.txt"; git -C "$1" add -A
  GIT_AUTHOR_NAME=$who GIT_AUTHOR_EMAIL=$mail GIT_COMMITTER_NAME=$who GIT_COMMITTER_EMAIL=$mail \
  GIT_AUTHOR_DATE="$2T12:00:00" GIT_COMMITTER_DATE="$2T12:00:00" git -C "$1" commit -q -m "$4"
}
init() { git init -q -b main "$1"; git -C "$1" config user.name Pluto; git -C "$1" config user.email pluto@example.com; }

init api; init web
c api 2025-06-01 me "Add rate limiter for login endpoint"
c api 2025-06-02 me "Add CSV export endpoint for things"
c api 2025-06-03 me "Fix null pointer in thing lookup"
c api 2025-06-04 me "docs: describe CSV export endpoint"
c api 2025-06-04 other "Add payment refund flow"
c api 2025-06-05 me "Add audit log table and writer"
c api 2025-06-06 me "WIP"
c api 2025-06-09 me "Add webhook retries with backoff"
git -C api checkout -q -b feature/search
c api 2025-06-05 me "Add full-text search over things"
git -C api checkout -q main
c web 2025-05-28 me "Add Thai translations"
c web 2025-06-02 me "Add Export CSV button on things page"
c web 2025-06-03 me "Add dark mode toggle"
c web 2025-06-04 me "Redesign settings page layout"
c web 2025-06-05 other "Add onboarding tour for new users"
c web 2025-06-06 me "Add pagination to things table"
