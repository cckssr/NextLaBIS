---
title: Issues and planning
description: Epics, features and tasks, labels, milestones and the progress report.
sidebar:
  order: 5
---

## Hierarchy

| Level    | Meaning                                                                   | Label           |
| -------- | ------------------------------------------------------------------------- | --------------- |
| Epic     | One section of the [feature list](../ui-feature-list.md)                  | `type:epic`     |
| Feature  | One thing a user can do; sub-issue of an epic                             | `type:feature`  |
| Task     | One implementation step, usually one PR; sub-issue of a feature           | `type:task`     |
| Bug      | A defect, with the domain and phase where it was found                    | `type:bug`      |
| Upstream | A bug or missing feature in openBIS itself, see [below](#upstream-issues) | `type:upstream` |

Use GitHub's sub-issues for the hierarchy, not checklists in the text. Progress is calculated from them.

The [epic overview](../epics.md) lists all epics by phase. When the milestone of an epic changes, its row moves to the other phase.

The [feature list](../ui-feature-list.md) links every section to its epic and every feature to its issue. The link is added there when the issue of a feature is created.

## Labels

Every issue has one label each for type, phase and domain. [Upstream issues](#upstream-issues) have no phase and no status.

| Group    | Values                                                                                                                                             |
| -------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| Type     | `type:epic`, `type:feature`, `type:task`, `type:bug`, `type:docs`, `type:refactor`, `type:todo`, `type:upstream`                                   |
| Phase    | `phase:1-visual-first`, `phase:2-api`, `phase:3-advanced`, `phase:backlog`                                                                         |
| Domain   | `domain:auth`, `domain:nav`, `domain:entities`, `domain:datastore`, `domain:props`, `domain:search`, `domain:exim`, `domain:admin`, `domain:infra` |
| Priority | `priority:critical`, `priority:high`, `priority:medium`, `priority:low`                                                                            |
| Status   | `status:backlog`, `status:needs-scoping`, `status:ready`, `status:in-progress`, `status:needs-review`, `status:blocked`                            |

## Upstream issues

Problems that only the openBIS team can solve are tracked here with the template *openBIS (upstream)*, one issue per problem. An issue in this repository does not reach the openBIS team: it has to be sent to them separately, to the helpdesk (`openbis-support@id.ethz.ch`) for a bug or to the [community forum](https://community.openbis.ch/) for an idea.

They carry `type:upstream`, a domain and the labels below, but no phase, status or milestone: when they are solved is up to the openBIS team.

| Label               | Meaning                                              |
| ------------------- | ---------------------------------------------------- |
| `upstream:bug`      | openBIS behaves wrongly                              |
| `upstream:feature`  | openBIS lacks something NextLaBIS needs              |
| `upstream:docs`     | The openBIS documentation is wrong or incomplete     |
| `upstream:reported` | Sent to the openBIS team; the issue links the report |

Work in NextLaBIS that depends on the problem, including a workaround, gets its own issue and links the upstream issue. Close the upstream issue when openBIS has fixed or declined it and the workaround is removed or documented as permanent.

## Milestones

Each phase is a milestone. Epics carry it, and sub-issues without a milestone inherit it from their epic. To move one feature to another phase, set its milestone by hand; the automation never overwrites it.

## Progress report

`.github/workflows/progress-report.yml` updates the pinned issue *Milestone progress report* and adds each report as a comment. Whether it runs depends on the default branch, see [CI and automation](ci.md#which-branch-a-workflow-runs-from). To run the scripts locally (requires `gh auth login`):

```bash
node .github/scripts/sync-milestones.mjs --dry-run
node .github/scripts/progress-report.mjs --days 14
```

## Titles

- `[Epic] Authentication & Session Management`
- `[Feature] Personal access tokens: create, list, revoke`
- `[Bug] Token form crashes on empty validity`
- `[openBIS] Project leader cannot be changed through the V3 API`
