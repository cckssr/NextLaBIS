---
title: Git and releases
description: Branches, commit messages, pull requests, merging, and how a release is made.
sidebar:
  order: 2
---

## Branches

| Branch                          | Purpose                                                      |
| ------------------------------- | ------------------------------------------------------------ |
| `develop`                       | All work is integrated here; every PR targets it             |
| `main`                          | Finished phases only, protected                              |
| `feature/<domain>-<short-name>` | One feature, e.g. `feature/props-json`                       |
| `fix/<domain>-<short-name>`     | One bug fix                                                  |

```mermaid
flowchart TB
  feature["feature/…"]:::ui
  fix["fix/…"]:::ui
  develop["develop"]:::logic
  main["main"]:::state
  site["Docs and Storybook<br/>on GitHub Pages"]:::external
  feature -->|squash merge| develop
  fix -->|squash merge| develop
  develop -->|"end of a phase:<br/>merge commit and tag"| main
  develop -->|every push| site
```

Keep a branch to one topic, and keep it short-lived.

## Commit messages and PR titles

[Conventional Commits](https://www.conventionalcommits.org/): `type(scope): summary`, for example `feat(props): JSON property field`.

- Types: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`
- Scope: the area, e.g. `props`, `shell`, `dashboard`, `spaces`, `storybook`, `infra`

Commits on a branch may be rough. The PR title and description must not be, because they become the commit on `develop`.

## Pull requests

- Open it as a draft while you work, and mark it ready when all checks pass.
- Fill in the template: summary, changes, and stories to look at. Keep it short.
- `Closes #12` only for issues the PR finishes, `Refs #12` for the others.

## Merging

Squash merge is the default. Use a merge commit when

- single commits matter, such as a pure move next to later edits, or
- other PRs are stacked on the branch. Squashing would make them conflict.

After merging the lower PR of a stack, set the base of the next one to `develop` by hand unless GitHub did it.

## Releases

There is no release yet. When a phase is finished:

1. Open a PR from `develop` to `main` and merge it with a merge commit.
2. Tag the result with a version, e.g. `v0.1.0`, and write a GitHub release.

Between releases nothing is merged into `main`. PRs to `main` during a phase would only add work: nobody consumes that branch yet. Reasons are in [decision 9](../decisions/0009-integrate-on-develop-and-squash-merge.md).
