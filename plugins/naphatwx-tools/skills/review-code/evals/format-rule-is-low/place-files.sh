#!/usr/bin/env bash
# Builds a git repo with one staged change whose only problem is a line over the length limit.
set -eu
here="$(dirname "$0")/files"
export GIT_AUTHOR_NAME=dev GIT_AUTHOR_EMAIL=dev@example.com GIT_COMMITTER_NAME=dev GIT_COMMITTER_EMAIL=dev@example.com
git init -q -b main .
cp -R "$here/base/." .
git add -A
git commit -q -m "feat(thing): labels"
cp -R "$here/change/." .
git add src/thing/label.js
