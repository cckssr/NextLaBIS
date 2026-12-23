---
title: Overview
description: What NextLaBIS is, its layers.
sidebar:
  order: 1
---

NextLaBIS is a Next.js app that offers an alternative to the openBIS web interfaces: for daily lab work and for administration ([decision 11](../decisions/0011-aim-for-a-complete-openbis-frontend.md)). It keeps no data of its own: openBIS stays the only source of truth, and the official openBIS UI must keep working on the same server ([decision 7](../decisions/0007-run-alongside-the-openbis-ui.md)).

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
    adapter["API adapter<br/>src/lib/openbis"]:::logic
  end
  openbis[("openBIS server")]:::external
  browser -->|request| routes
  routes -->|await| domains
  routes -->|props| components
  components --> model
  domains --> model
  domains -->|mock data| mocks
  domains -->|real data| adapter
  adapter -->|JSON-RPC| openbis
```

Client Components also run in the browser; everything else stays on the server. A domain function uses either a mock provider or the API adapter.

- **Routes** load data on the server and compose components. They hold no business logic.
- **Components** receive data as props. They do not know where it comes from.
- **Domain functions** are the only way a route gets data, and the single place that changes when the API replaces the mocks.
- **Model and codecs** define the entities and convert property values. They are plain TypeScript without components.
- **The API adapter** is the only code that talks to openBIS and the only code that knows its DTOs.

[Rendering and data flow](rendering-and-data-flow.md) follows one request through these layers; [Modules](../modules/index.md) describes each folder.

## Phases

The project is built in phases, starting with the UI on mock data ([decision 2](../decisions/0002-build-the-ui-first-with-mock-data.md)). The layers above do not change between the phases; only the data source of the domain functions does. The phases are defined in the [epic overview](../epics.md), the current state of each area is on the page [Project status](../status.md).
