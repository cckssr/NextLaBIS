# Project Management

NextLaBIS tracks work through a three-level hierarchy — **Epic → Feature → Task** — using GitHub Issues and GitHub Projects. This document is the single source of truth for labels, workflows, and project board setup.

## Contents

- [Project Management](#project-management)
  - [Contents](#contents)
  - [Hierarchy](#hierarchy)
  - [Labels](#labels)
    - [Type](#type)
    - [Phase](#phase)
    - [Domain (maps to checklist sections)](#domain-maps-to-checklist-sections)
    - [Priority](#priority)
    - [Status](#status)
    - [Utility](#utility)
  - [GitHub Projects Setup](#github-projects-setup)
    - [Board: "NextLaBIS Roadmap"](#board-nextlabis-roadmap)
      - [Custom Fields](#custom-fields)
      - [Views](#views)
      - [Automation (built-in GitHub Actions)](#automation-built-in-github-actions)
    - [Milestones](#milestones)
    - [Progress Reporting](#progress-reporting)
  - [Workflow](#workflow)
    - [1. Planning an Epic](#1-planning-an-epic)
    - [2. Breaking Down Features](#2-breaking-down-features)
    - [3. Executing Tasks](#3-executing-tasks)
    - [4. Branch and PR](#4-branch-and-pr)
    - [5. Closing Out](#5-closing-out)
  - [Issue Writing Guidelines](#issue-writing-guidelines)
    - [Good issue titles](#good-issue-titles)
    - [Avoid](#avoid)
  - [Phase 1 Active Epics](#phase-1-active-epics)
  - [Keeping the Board Healthy](#keeping-the-board-healthy)

---

## Hierarchy

```text
Epic  (type:epic)
  └── Feature  (type:feature)
        └── Task / Sub-issue  (type:task)
```

| Level       | Definition                                                                                                                                            | Example                                        |
| ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- |
| **Epic**    | A major initiative mapping to one section of the [feature checklist](NEW_UI_FEATURE_CHECKLIST.md). Spans multiple features; may span multiple phases. | §1 Authentication & Session Management         |
| **Feature** | A single user-facing capability within an epic. Has clear Phase 1 (UI) and Phase 2 (API) task lists.                                                  | Personal Access Token (PAT) management         |
| **Task**    | A focused implementation step: one component, one API call, one refactor. Assigned to a single contributor.                                           | Build `PATListTable.client.tsx` with mock data |
| **Bug**     | A defect or regression. Linked to the domain and phase where it was found.                                                                            | PAT creation form crashes on empty input       |

---

## Labels

All labels follow a `namespace:value` pattern. **Every issue must have one label from each of the first three namespaces** (type, phase, domain).

### Type

| Label           | Colour           | Use                                     |
| --------------- | ---------------- | --------------------------------------- |
| `type:epic`     | `#0052CC` blue   | Large multi-feature initiative          |
| `type:feature`  | `#0075CA` blue   | Single user-facing capability           |
| `type:task`     | `#E4E669` yellow | Focused implementation step or chore    |
| `type:bug`      | `#D73A4A` red    | Defect or regression                    |
| `type:docs`     | `#0075CA` blue   | Documentation-only change               |
| `type:refactor` | `#E4E669` yellow | Code restructuring, no behaviour change |
| `type:todo`     | `#55e9e6` cyan   | To-Do item from checklist or comments   |

### Phase

| Label                  | Colour               | Use                          |
| ---------------------- | -------------------- | ---------------------------- |
| `phase:1-visual-first` | `#0E8A16` green      | Visual UI with mock data     |
| `phase:2-api`          | `#5319E7` purple     | openBIS API integration      |
| `phase:3-advanced`     | `#B60205` dark red   | Advanced ELN / LIMS features |
| `phase:backlog`        | `#C5DEF5` light blue | Not yet assigned to a phase  |

### Domain (maps to checklist sections)

| Label              | Colour          | Checklist section(s)           |
| ------------------ | --------------- | ------------------------------ |
| `domain:auth`      | `#F9D0C4` peach | §1 Authentication & Sessions   |
| `domain:nav`       | `#F9D0C4` peach | §2 Navigation & Layout         |
| `domain:entities`  | `#F9D0C4` peach | §3 Core Entity CRUD            |
| `domain:datastore` | `#F9D0C4` peach | §4 File Management             |
| `domain:props`     | `#F9D0C4` peach | §5 Property System             |
| `domain:search`    | `#F9D0C4` peach | §8 Search & Discovery          |
| `domain:exim`      | `#F9D0C4` peach | §10 Import & Export            |
| `domain:admin`     | `#F9D0C4` peach | §25 Server Administration      |
| `domain:infra`     | `#F9D0C4` peach | CI/CD, tooling, infrastructure |

### Priority

| Label               | Colour                 | Use                             |
| ------------------- | ---------------------- | ------------------------------- |
| `priority:critical` | `#B60205` red          | Blocks current phase or release |
| `priority:high`     | `#E4E669` orange       | Core phase goal                 |
| `priority:medium`   | `#FEF2C0` light yellow | Should be done in phase         |
| `priority:low`      | `#FFFFFF` white        | Nice to have                    |

### Status

| Label                  | Colour               | Use                                 |
| ---------------------- | -------------------- | ----------------------------------- |
| `status:backlog`       | `#E1E4E8` grey       | Not ready to start                  |
| `status:ready`         | `#C2E0C6` green      | Scoped, unblocked, ready to pick up |
| `status:in-progress`   | `#0075CA` blue       | Actively being worked on            |
| `status:needs-review`  | `#8256D0` purple     | PR open, awaiting review            |
| `status:blocked`       | `#D93F0B` red-orange | Blocked by dependency or question   |
| `status:needs-scoping` | `#FEF2C0` yellow     | Needs further design/planning       |

### Utility

| Label              | Colour           | Use                             |
| ------------------ | ---------------- | ------------------------------- |
| `good first issue` | `#7057FF` purple | Suitable for new contributors   |
| `help wanted`      | `#008672` teal   | Extra attention needed          |
| `type:report`      | `#1D76DB` blue   | Automated progress report issue |

---

## GitHub Projects Setup

### Board: "NextLaBIS Roadmap"

Create one GitHub Project (Projects v2) for the repository. Recommended configuration:

#### Custom Fields

| Field          | Type          | Options                                                                                                                          |
| -------------- | ------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `Phase`        | Single select | Phase 1 · Phase 2 · Phase 3 · Backlog                                                                                            |
| `Priority`     | Single select | Critical · High · Medium · Low                                                                                                   |
| `Domain`       | Single select | Auth · Navigation · Entities · Files · Properties · Types · Users · Search · Grids · Import/Export · ELN · Admin · Shell · Infra |
| `Sprint`       | Iteration     | 2-week iterations starting from project kick-off                                                                                 |
| `Story Points` | Number        | Fibonacci: 1, 2, 3, 5, 8, 13                                                                                                     |

#### Views

| View name     | Layout | Grouping                                                               |
| ------------- | ------ | ---------------------------------------------------------------------- |
| **Kanban**    | Board  | Grouped by `Status` (Backlog → Ready → In Progress → In Review → Done) |
| **By Phase**  | Table  | Grouped by `Phase`, sorted by `Priority`                               |
| **By Domain** | Table  | Grouped by `Domain`, sorted by `Priority`                              |
| **Sprint**    | Board  | Filtered to current `Sprint`, grouped by `Status`                      |

#### Automation (built-in GitHub Actions)

| Trigger                  | Action                       |
| ------------------------ | ---------------------------- |
| Issue opened             | Set status → **Backlog**     |
| Issue assigned           | Set status → **Ready**       |
| PR opened (linked issue) | Set status → **In Progress** |
| PR ready for review      | Set status → **In Review**   |
| PR merged & issue closed | Set status → **Done**        |

> Enable these in the project's **Workflows** tab (Auto-add items, Pull requests, Issues).

### Milestones

One milestone per phase. Epics carry the milestone; their sub-issues (features, tasks) inherit it automatically (see [Progress Reporting](#progress-reporting)), so the milestone bar shows finished features, not just finished epics.

| Milestone                     | Goal                                                           |
| ----------------------------- | -------------------------------------------------------------- |
| `Phase 1 (Visual-First)`      | All core UI views with mock data, every component in Storybook |
| `Phase 2 (API Integration)`   | openBIS JSON-RPC API, authentication, real data                |
| `Phase 3 (Advanced Features)` | Advanced ELN / LIMS features                                   |

To deliberately move a single feature to another phase, set its milestone by hand: the sync never overwrites an existing milestone.

### Progress Reporting

Progress is reported automatically from the issue tree, so it stays consistent without manual bookkeeping.

- **Workflow**: `.github/workflows/progress-report.yml` runs every Monday 06:00 UTC (and on demand via _Actions → Progress report → Run workflow_).
- **Step 1, milestone sync**: `.github/scripts/sync-milestones.mjs` gives every sub-issue without a milestone the milestone of its epic.
- **Step 2, report**: `.github/scripts/progress-report.mjs` lists each milestone's progress and due date, per-epic progress from sub-issues, issues closed and PRs merged in the window, and issues labeled `status:in-progress` / `status:ready`.
- **Output**: the pinned issue _Milestone progress report_ (label `type:report`) always shows the latest report in its body; each run also adds the report as a comment, which forms the progress history.
- **Locally**: `node .github/scripts/sync-milestones.mjs --dry-run` and `node .github/scripts/progress-report.mjs --days 14` (requires `gh auth login`).

Accurate reports depend on three habits: close feature issues through PRs (`Closes #N`), create new features as **sub-issues** of their epic, and keep `status:in-progress` / `status:ready` labels current.

------------------------- | ------------------------------------------------------ |
| `v0.1 – Phase 1 Complete` | All foundation UI views with mock data; Storybook docs |
| `v0.2 – Phase 2 Core` | Spaces, Collections, Objects, Datasets with real API |
| `v0.3 – Phase 2 Complete` | Auth, Users, Search, Grids fully integrated |
| `v1.0 – Phase 3` | Advanced ELN, File management, Import/Export |

---

## Workflow

### 1. Planning an Epic

1. Create an **Epic** issue using the Epic template.
2. Reference the checklist section (`docs/NEW_UI_FEATURE_CHECKLIST.md §N`).
3. Label: `type:epic`, `phase:X`, `domain:Y`, `priority:Z`, `status:needs-scoping`.
4. Add to project board; set `Phase` and `Domain` custom fields.

### 2. Breaking Down Features

1. For each major item within the epic, create a **Feature** issue.
2. Link to the parent epic with "Part of #N" in the body.
3. Use the Feature template — fill in both Phase 1 and Phase 2 task lists.
4. Label: `type:feature`, matching phase/domain/priority labels.
5. The epic's issue body should list child features as `- [ ] #N Feature name`.

### 3. Executing Tasks

1. Break features into **Task/Sub-issue** issues for granular work.
2. One task = one PR. Tasks should be completable in 1–2 days.
3. Label: `type:task`, matching phase/domain labels.
4. Assign to a contributor and set `status:in-progress`.

### 4. Branch and PR

1. Branch from `develop`: `git checkout -b feature/domain-short-name`
2. Commit frequently (messy is fine during development).
3. Before PR: clean up with `git rebase -i origin/develop`.
4. Open PR against `develop`; fill in the PR template.
5. Reference the task: "Closes #N" in the PR body, only for issues the PR finishes. For an issue it only advances, write "Refs #N" or "Part of #N"; that links the PR without closing anything.
6. Maintainer squash-merges; the commit message becomes: `type(domain): summary (#PR)`.

### 5. Closing Out

1. Merge PR → the issue closes automatically via "Closes #N" (see the Definition of Done in `CLAUDE.md`). GitHub itself only does this for merges into `main`; for PRs into `develop` the workflow `.github/workflows/close-linked-issues.yml` closes them and comments with the PR number (it uses the `pull_request` trigger: `pull_request_target` is only registered from the default branch `main`, so it never ran for `develop`; PRs from forks cannot close issues, close those by hand). An issue that still has open sub-issues stays open and gets a comment instead.
2. The parent epic's sub-issue progress and the milestone bar update automatically; no checklists to tick.
3. When all sub-issues of an epic are closed, close the epic.

---

## Issue Writing Guidelines

### Good issue titles

- `[Epic] Authentication & Session Management` — clear scope
- `[Feature] PAT management – create, list, revoke tokens` — clear deliverable
- `[Task] Build PATListTable.client.tsx with mock data` — specific, actionable
- `[Bug] PAT form crashes on empty validity input (domain:auth)` — includes domain

### Avoid

- Vague titles: "Fix auth stuff", "Update components"
- Scope creep: one feature per issue, one concern per task
- Missing labels: every issue must have type + phase + domain labels

---

## Phase 1 Active Epics

The following epics are in scope for Phase 1 (visual-first, mock data):

| #   | Epic                                                       | Checklist | Priority            |
| --- | ---------------------------------------------------------- | --------- | ------------------- |
| TBD | Navigation & App Shell                                     | §2        | `priority:critical` |
| TBD | Core Entity Views (Spaces, Collections, Objects, Datasets) | §3        | `priority:critical` |
| TBD | Data Grids & Tables                                        | §9        | `priority:high`     |
| TBD | Property Renderers (masterdata components)                 | §5        | `priority:high`     |
| TBD | Dashboard Overview                                         | §2.1      | `priority:medium`   |
| TBD | Forms & Input Validation (view/edit/create modes)          | §26       | `priority:medium`   |

---

## Keeping the Board Healthy

- **Weekly triage**: review `status:needs-scoping` issues, scope and move to `status:ready`.
- **Sprint planning**: pick issues from `status:ready`, assign contributors, move to `status:in-progress`.
- **Do not leave issues in `status:in-progress` without a linked PR** for more than 2 days — either open a draft PR or move the issue back to `status:ready`.
- **Stale issues** (no activity for 14 days): add `status:blocked` and comment with the blocker.
