#!/usr/bin/env bash
# Adds a section for a new version to CHANGELOG.md, from the PRs merged since
# the last release.
#
#   packaging/write-changelog.sh 0.2.0
set -euo pipefail
cd "$(dirname "$0")/.."

version="${1:?Usage: write-changelog.sh <version>}"
# Not a release candidate: the notes of a release repeat those of its own.
last=$(git tag --list 'v*' --sort=version:refname | { grep --invert-match -- - || true; } | tail -1)
start="${last:-$(git rev-list --max-parents=0 HEAD | tail -1)}"
npx --yes git-cliff@2.14.2 --config packaging/cliff.toml \
  --tag "v$version" --prepend CHANGELOG.md "$start..HEAD"
