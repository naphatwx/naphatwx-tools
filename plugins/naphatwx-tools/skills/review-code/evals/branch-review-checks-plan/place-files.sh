#!/usr/bin/env bash
set -eu
here="$(dirname "$0")/files"
export GIT_AUTHOR_NAME=dev GIT_AUTHOR_EMAIL=dev@example.com GIT_COMMITTER_NAME=dev GIT_COMMITTER_EMAIL=dev@example.com
export GIT_AUTHOR_DATE="2026-03-02T10:00:00+07:00" GIT_COMMITTER_DATE="2026-03-02T10:00:00+07:00"
git init -q -b main .
cp -R "$here/base/." .
git add -A
git commit -q -m "feat(thing): discount codes"
git checkout -q -b thing-discount-expiry
# The branch holds one commit, one uncommitted edit and two files git does not track.
cp -R "$here/committed/." .
git commit -q -am "feat(thing): cap the discount"
cp -R "$here/uncommitted/." .
