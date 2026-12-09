#!/usr/bin/env bash
set -eu
cp -R "$(dirname "$0")/files/." .
# A repo with no origin remote, so a bare IID cannot name a project.
git init -q -b main .
git add README.md
GIT_AUTHOR_DATE="2026-01-05T10:00:00+07:00" GIT_COMMITTER_DATE="2026-01-05T10:00:00+07:00" \
  git -c user.name=pluto -c user.email=pluto@example.com commit -q -m "init my-app"
