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

init my-app
c my-app 2025-09-14 me "Add password reset email"
c my-app 2025-09-15 me "Add bulk import of things from CSV upload"
c my-app 2025-09-15 me "chore: bump eslint to 9"
c my-app 2025-09-16 me "Add import progress bar and error report"
c my-app 2025-09-16 me "Fix timezone bug in due date picker"
c my-app 2025-09-17 me "docs: update README for bulk import"
c my-app 2025-09-17 other "Add SSO login with pluto provider"
c my-app 2025-09-18 me "Add role-based access to thing settings"
c my-app 2025-09-18 me "Cache thing list queries in Redis"
c my-app 2025-09-19 me "Add weekly digest email of thing changes"
c my-app 2025-09-20 me "style: format with prettier"
c my-app 2025-09-22 me "Add thing archive feature"
