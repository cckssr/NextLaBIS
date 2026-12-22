---
title: "9. Integrate on develop and squash-merge"
description: develop collects all work, main only receives finished phases, and each PR becomes one commit.
date: 2026-12-20
status: accepted
sidebar:
  order: 9
---

## Context

There is no release yet. Work happens in many small PRs, often with exploratory commits.

## Decision

`develop` is the default branch. All PRs target it and are squash-merged; the PR title and description become the commit. `main` receives a merge from `develop` when a phase is finished. A merge commit is used instead when single commits matter or other PRs are stacked on top.

## Consequences

- The history of `develop` has one entry per change, so PR descriptions have to be short and complete.
- `main` can be far behind during a phase. That is intended.
- Workflow files behave differently depending on the trigger, see [CI and automation](../workflows/ci.md#which-branch-a-workflow-runs-from).
