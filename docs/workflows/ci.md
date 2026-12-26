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
| `.github/workflows/ci.yml`                  | PRs that change `nextapp/`                 | Naming, stories, lint, types, unit tests, build; story tests and Storybook build      |
| `.github/workflows/docs.yml`                | PRs that change docs or app code; push to `develop` | Checks and builds the documentation; on push, publishes site and Storybook |
| `.github/workflows/close-linked-issues.yml` | PR merged into `develop`                   | Closes issues named with `Closes #…`, unless they have open sub-issues    |
| `.github/workflows/progress-report.yml`     | Mondays 06:00 UTC, or by hand              | Gives sub-issues the milestone of their epic and updates the progress report issue |

## Which branch a workflow runs from

GitHub decides by the trigger which version of a workflow file is used:

| Trigger                         | File is taken from                        |
| ------------------------------- | ----------------------------------------- |
| `push`                          | The pushed branch                         |
| `pull_request`                  | The merge result of the PR                |
| `schedule`, `pull_request_target` | The default branch                      |
| `workflow_dispatch`             | The chosen branch, but only if the file also exists on the default branch |

That is one reason why `develop` is the default branch: `main` can lag behind for a whole phase, and scheduled workflows would run an old version or not at all.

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
