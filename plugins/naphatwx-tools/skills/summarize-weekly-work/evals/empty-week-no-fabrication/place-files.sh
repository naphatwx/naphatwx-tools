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
c my-app 2025-02-26 me "Add thing search filters"
c my-app 2025-03-02 me "Add export of things to PDF"
c my-app 2025-03-04 other "Add notification preferences page"
c my-app 2025-03-06 other "Fix flaky checkout test"
c my-app 2025-03-10 me "Add thing sharing links"
