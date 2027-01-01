#!/usr/bin/env bash
# Prints what CHANGELOG.md says about a version, e.g. release-notes.sh 0.2.0
set -euo pipefail
cd "$(dirname "$0")/.."

notes=$(awk -v version="${1:?Usage: release-notes.sh <version>}" '
  /^## / { inside = ($2 == version); next }
  inside' CHANGELOG.md)
[[ -n "${notes//[[:space:]]/}" ]] || { echo "CHANGELOG.md has nothing about $1" >&2; exit 1; }
echo "$notes"
