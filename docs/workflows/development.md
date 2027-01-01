---
title: Building a feature
description: From issue to merged pull request, step by step.
sidebar:
  order: 1
---

```mermaid
flowchart LR
  subgraph a["Prepare"]
    direction TB
    issue["Issue"]:::external --> branch["Branch"]:::external --> props["Props and mocks"]:::logic
  end
  subgraph b["Build"]
    direction TB
    story["Component<br/>and stories"]:::ui --> page["Wire the page"]:::ui --> docs["Docs"]:::ui
  end
  subgraph c["Deliver"]
    direction TB
    checks["Checks"]:::logic --> pr["PR to develop"]:::state
  end
  a --> b --> c
```

1. **Pick an issue** labelled `status:ready` in the current phase. If it is unclear what "done" means, clarify that first.
2. **Create a branch** from `develop`, see [Git and releases](git-and-releases.md).
3. **Define the props.** They are the contract that the API has to fulfil, so use the entity model and the terms from the [glossary](../glossary.md).
4. **Add mock data** in `nextapp/src/lib/mocks/`, including awkward cases.
5. **Build the component in Storybook**, one story per state, see [Storybook](storybook.md).
6. **Wire the page** through a domain function, see [Data layer](../modules/data-layer.md).
7. **Update the documentation**, see [Documentation](documentation.md).
8. **Run the checks** below and open the PR.

## Checks before a PR

Run in `nextapp/`:

```bash
npm run check-naming
npm run check-stories
npm run lint
npm run typecheck
npm run test-unit
npm run test-storybook
npm run build
```

After changes to the API adapter, also run `npm run test-openbis` against a real server; CI repeats it on both versions, see [API adapter](../modules/openbis.md#tests-against-a-real-server).

Run in `docs-site/` after changes to the documentation, or after moving or renaming files:

```bash
npm run check-docs
npm run build
```

## Definition of done

A Phase 1 feature is done when its PR is merged and contains

- the components, with stories for all states,
- mock data, and a page that gets it through a domain function,
- the updated module page, and a decision record if one was needed,
- `Closes #<issue>` in the description, for issues it finishes.

API work for the same feature is a separate Phase 2 issue.
