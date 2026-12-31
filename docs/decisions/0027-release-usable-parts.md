---
title: "27. Release usable parts, tested on main"
description: A release follows a usable part instead of a phase, and its version and changelog come from PR titles.
date: 2026-12-30
status: accepted
sidebar:
  order: 27
---

Changes the rule for releases in [decision 9](0009-integrate-on-develop-and-squash-merge.md); its branches and merge methods stay.

## Context

Releases were planned for the end of a phase. The phases no longer describe the state: reading and saving with openBIS belongs to phase 2 and is built while phase 1 is open. Others can only install and test NextLaBIS with a fixed version.

## Decision

- A release is made as soon as a usable part is finished. Before 1.0 it is marked as pre-release.
- `git-cliff` finds the version and writes the changelog from the titles of the merged PRs. A person checks both before the release.
- All tests run on `main`, also against openBIS 7 and 20.10. Only then the tag is created, and exactly the tested archive is published, as a file and as a container image.

## Alternatives

- **`release-please`** creates tag and release when its own PR is merged. With `develop` and `main`, the tag would come before the tests on `main`, or `main` would have to be merged back after each release.
- **A tag set by hand that starts the release** needs no workflow for the preparation, but version, changelog, and tag can contradict each other.
- **Only a container image** is less to maintain, but excludes servers without Docker or Podman.

## Consequences

- The title of a PR has consequences for operators, so CI checks its form.
- Releases need two merges, and settings in GitHub ([CI](../workflows/ci.md#settings-for-releases)).
- The tag is on the last commit of `develop` in the release, not on the merge commit in `main`. The files are the same, and the next release finds it in the history of `develop`.
