---
title: CI and automation
description: What each GitHub workflow does, when it runs, and which branch it runs from.
sidebar:
  order: 4
covers:
  - .github/workflows
  - .github/scripts
---

| Workflow                                    | Runs on                                    | Does                                                                      |
| ------------------------------------------- | ------------------------------------------ | ------------------------------------------------------------------------- |
| `.github/workflows/ci.yml`                  | Every PR; called by `release.yml`; every night on `develop`; by hand | Naming, stories, lint, types, unit tests, build; story tests and Storybook build; [tests against openBIS](#which-tests-run-when) |
| `.github/workflows/pr-title.yml`            | Every PR                                   | Checks that the title is a [Conventional Commit](git-and-releases.md#commit-messages-and-pr-titles) |
| `.github/workflows/prepare-release.yml`     | By hand; when its PR is merged into `develop` | Version, changelog, and the PRs of a [release](git-and-releases.md#releases) |
| `.github/workflows/release.yml`             | Push to `main`                             | All tests, then image, tag, and GitHub release if the version is new |
| `.github/workflows/docs.yml`                | PRs that change docs or app code; push to `develop` | Checks and builds the documentation; on push, publishes site and Storybook |
| `.github/workflows/close-linked-issues.yml` | PR merged into `develop`                   | Closes issues named with `Closes #…`, unless they have open sub-issues    |
| `.github/workflows/progress-report.yml`     | Mondays 06:00 UTC, or by hand              | Gives sub-issues the milestone of their epic and updates the progress report issue |

## Which tests run when

The job `changes` of `ci.yml` decides which of the other jobs run:

| Job | PR into `main`, push to `main`, night | Other PRs |
| --- | --- | --- |
| `ci`, `storybook` | always | if `nextapp/` changes |
| `packages` | always | if something changes that the [release packages](#release-packages) depend on |
| `openbis (7.1.0)`, `openbis (20.10.13)` | always | if the API adapter, its tests, or the mock data script change |

- **A job that is not needed is skipped**, which counts as passed. All jobs can therefore be required checks.
- **PRs into other branches are tested as well**, so every PR of a stack has a result of its own.
- **The openBIS jobs start a server of their own** in containers and fill it with the mock data, see [Tests against a real server](../modules/openbis.md#tests-against-a-real-server).

## Release packages

`packaging/` turns a build into what others [install](../operation/installation.md):

```bash
cd nextapp && npm run build && cd ..
packaging/build-archive.sh                         # creates packaging/dist/
nextapp/openbis-tests/server/start.sh 7.1.0
packaging/test-packages.sh 7.1.0                   # installs them and signs in
```

| Part | Content |
| --- | --- |
| Archive `nextlabis-<version>.tar.gz` | The app, `INSTALL.md` (the installation page of this version), the changelog, the license, and `examples/` |
| Container image | The unpacked archive on the official Node.js image |
| `packaging/examples/` | `compose.yaml`, a systemd unit, and the configuration of nginx. The settings come from `nextapp/.env.example` |

The archive contains only JavaScript, so it runs on every processor. `nextapp/scripts/complete-build.mjs` removes the only native library, `sharp`, which the app does not use. The test also makes sure that no mock data is in it.

## Which branch a workflow runs from

GitHub decides by the trigger which version of a workflow file is used:

| Trigger                         | File is taken from                        |
| ------------------------------- | ----------------------------------------- |
| `push`                          | The pushed branch                         |
| `pull_request`                  | The merge result of the PR                |
| `schedule`, `pull_request_target` | The default branch                      |
| `workflow_dispatch`             | The chosen branch, but only if the file also exists on the default branch |

That is one reason why `develop` is the default branch: `main` lags behind between releases, and scheduled workflows would run an old version or not at all.

## Publishing

A push to `develop` publishes to GitHub Pages: the documentation at `/NextLaBIS/`, Storybook at `/NextLaBIS/storybook/`. A PR builds and tests both but publishes nothing.

```mermaid
flowchart TB
  push(["Push to develop"]):::external
  docs["docs/<br/>built by docs-site"]:::ui
  stories["Stories in nextapp/<br/>built by Storybook"]:::ui
  site["One website"]:::logic
  pages[("GitHub Pages")]:::external
  push --> docs & stories
  docs -->|"/"| site
  stories -->|"/storybook/"| site
  site --> pages
```

This needs two repository settings:

- **Settings → Pages → Source**: GitHub Actions.
- **Settings → Environments → github-pages**: `develop` must be an allowed deployment branch.

## Settings for releases

- **Settings → Actions → General → Workflow permissions**: *Allow GitHub Actions to create and approve pull requests*.
- **Settings → Rules → Rulesets**, for `main`: *Require a pull request before merging* with *Merge* as the only allowed method, and *Require status checks to pass* with `ci`, `storybook`, `packages`, `openbis (7.1.0)`, and `openbis (20.10.13)`.
- **Packages → nextlabis → Package settings**: visibility *Public*, once after the first release. Before that, others cannot download the image.
