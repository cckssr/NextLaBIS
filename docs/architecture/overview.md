---
title: Overview
description: What NextLaBIS is, its layers, and the phase it is in.
sidebar:
  order: 1
---

NextLaBIS is a Next.js app that offers an alternative to the openBIS web interfaces: first for daily lab work, later also for administration ([decision 11](../decisions/0011-aim-for-a-complete-openbis-frontend.md)). It keeps no data of its own: openBIS stays the only source of truth, and the official openBIS UI must keep working on the same server ([decision 7](../decisions/0007-run-alongside-the-openbis-ui.md)).

## Layers

```mermaid
flowchart TB
  browser(["Browser"]):::external
  subgraph next["NextLaBIS server (Next.js)"]
    routes["Routes<br/>src/app"]:::ui
    components["Components<br/>src/components"]:::ui
    domains["Domain functions<br/>src/lib/…/get…Overview"]:::logic
    model["Model and codecs<br/>src/lib/model, src/lib/properties"]:::logic
    mocks["Mock providers<br/>src/lib/…/mockProvider"]:::state
    adapter["API adapter<br/>src/lib/openbis"]:::planned
  end
  openbis[("openBIS server")]:::external
  browser -->|request| routes
  routes -->|await| domains
  routes -->|props| components
  components --> model
  domains --> model
  domains -->|Phase 1| mocks
  domains -.->|Phase 2| adapter
  adapter -.->|JSON-RPC| openbis
```

Client Components also run in the browser; everything else stays on the server. Dashed parts are planned.

- **Routes** load data on the server and compose components. They hold no business logic.
- **Components** receive data as props. They do not know where it comes from.
- **Domain functions** are the only way a route gets data, and the single place that changes when the API replaces the mocks.
- **Model and codecs** define the entities and convert property values. They are plain TypeScript without components.
- **The API adapter** does not exist yet. It will be the only code that talks to openBIS.

[Rendering and data flow](rendering-and-data-flow.md) follows one request through these layers; [Modules](../modules/index.md) describes each folder.

## Phases

| Phase           | Scope                                       | Not allowed yet                              |
| --------------- | ------------------------------------------- | -------------------------------------------- |
| **1 (current)** | UI components, mock data, Storybook stories | openBIS calls, authentication, `/app/api/*`  |
| 2               | openBIS API, authentication, real data      | Skipping the adapter from components         |
| 3               | Advanced ELN and LIMS features              |                                              |

Phases are GitHub milestones; the [epic overview](../epics.md) lists what belongs to each. [Decision 2](../decisions/0002-build-the-ui-first-with-mock-data.md) explains why the UI comes first.

## What exists today

| Area                                | State                                                                  |
| ----------------------------------- | ---------------------------------------------------------------------- |
| Property fields                     | One field per data type is done, except the `ARRAY_*` types and rich text |
| Space page                          | Built, with mock data                                                  |
| Dashboard                           | Spaces with mock data; activities and search are not functional         |
| Object page                         | Properties in view and edit mode with mock data; saving is a mock and stores nothing |
| Project, collection, dataset pages  | Route and breadcrumbs only                                             |
| Inventory, search, create, settings, user pages | Placeholder                                                |
| Entity form                         | Built (`EntityPropertyForm`), used on the object page                  |
| API access, authentication          | Phase 2                                                                |
