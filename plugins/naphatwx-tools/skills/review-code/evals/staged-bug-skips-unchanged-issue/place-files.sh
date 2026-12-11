#!/usr/bin/env bash
# Builds a git repo on branch thing-discount-expiry with one staged change to src/thing/discount.js.
set -eu
here="$(dirname "$0")/files"
export GIT_AUTHOR_NAME=dev GIT_AUTHOR_EMAIL=dev@example.com GIT_COMMITTER_NAME=dev GIT_COMMITTER_EMAIL=dev@example.com
export GIT_AUTHOR_DATE="2026-03-02T10:00:00+07:00" GIT_COMMITTER_DATE="2026-03-02T10:00:00+07:00"
git init -q -b main .
cp -R "$here/base/." .
git add -A
git commit -q -m "feat(thing): discount codes"
git checkout -q -b thing-discount-expiry
# status.md makes specs/042-... a Spec Kit task folder; the earlier round is placed beside it.
printf '# 042 thing discount expiry\n- Phase: 3 · Apps: api\n- Branch: thing-discount-expiry\n' > specs/042-thing-discount-expiry/status.md
mkdir -p specs/042-thing-discount-expiry/review-code
cp "$here/review-staged-round-1.md" specs/042-thing-discount-expiry/review-code/
cp -R "$here/change/." .
git add src/thing/discount.js
