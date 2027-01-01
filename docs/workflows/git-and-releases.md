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
| `main`                          | Releases only, protected                                     |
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
  develop -->|"release:<br/>merge commit and tag"| main
  develop -->|every push| site
```

Keep a branch to one topic, and keep it short-lived.

## Commit messages and PR titles

[Conventional Commits](https://www.conventionalcommits.org/): `type(scope): summary`, for example `feat(props): JSON property field`.

- Types: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`
- Scope: the area, e.g. `props`, `shell`, `dashboard`, `spaces`, `storybook`, `infra`

CI checks the title of every PR.

Commits on a branch may be rough. The PR title and description must not be, because they become the commit on `develop`.

## Pull requests

- A PR starts as a draft and is marked ready when all checks pass.
- Fill in the template: summary, changes, and stories to look at. Keep it short.
- `Closes #12` only for issues the PR finishes, `Refs #12` for the others.

## Merging

Squash merge is the default. Use a merge commit when

- single commits matter, such as a pure move next to later edits, or
- other PRs are stacked on the branch. Squashing would make them conflict.

After merging the lower PR of a stack, set the base of the next one to `develop` by hand unless GitHub did it.

## Releases

A release is made as soon as a usable part is finished, not only at the end of a phase ([decision 27](../decisions/0027-release-usable-parts.md)). Workflows do the work; a person starts it, checks the text, and merges twice:

```mermaid
flowchart TB
  start(["Start Prepare release"]):::external
  notes["PR into develop:<br/>version and changelog"]:::logic
  main["PR into main"]:::logic
  tests["All tests on main"]:::state
  release["Image, tag, and<br/>GitHub release"]:::external
  start --> notes
  notes -->|"checked and merged"| main
  main -->|"tests approved,<br/>merged with a merge commit"| tests
  tests -->|passed| release
```

1. Start the workflow [Prepare release](https://github.com/cckssr/NextLaBIS/actions/workflows/prepare-release.yml) on `develop`, usually without a version. It opens a PR with the version and the changelog.
2. Correct the text in `CHANGELOG.md` if necessary, click *Approve workflows to run*, and merge the PR when the tests have passed. A PR from `release/<version>` into `main` follows.
3. Click *Approve workflows to run* in that PR as well, which starts all tests, and merge it with a **merge commit**.
4. All tests run again on `main`. If they pass, `release.yml` publishes the packages that these tests have installed.

If a test fails on `main`, nothing is published. Fix it on `develop` and start again. If only publishing fails, run the failed job again.

### Versions

`nextapp/package.json` has the version. The titles of the PRs merged since the last release decide the next one ([Semantic Versioning](https://semver.org/)):

| Title | Before 1.0 | From 1.0 on |
| --- | --- | --- |
| `fix(…)`, `perf(…)` | 0.1.0 → 0.1.1 | 1.1.0 → 1.1.1 |
| `feat(…)` | 0.1.0 → 0.2.0 | 1.1.0 → 1.2.0 |
| Breaking: `feat(…)!`, `fix(…)!` | 0.1.0 → 0.2.0 | 1.1.0 → 2.0.0 |
| Others | not in the changelog | not in the changelog |

- **Breaking is what an operator has to act on**, such as a renamed setting, a new requirement, or another format of the branding folder.
- **The scope `branding`** has its own heading in the changelog.
- **Release candidates** need a version in step 1, e.g. `0.2.0-rc.1`. The notes of the release repeat what theirs said.
- Versions before 1.0 and release candidates are marked as pre-release on GitHub. The image tag `latest` never points to a release candidate.

Between releases nothing is merged into `main`. Reasons are in [decision 9](../decisions/0009-integrate-on-develop-and-squash-merge.md).
