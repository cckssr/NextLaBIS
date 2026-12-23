---
title: Data layer
description: Domain functions, entity model, mock data and helpers in src/lib.
sidebar:
  order: 6
covers:
  - nextapp/src/lib/spaces
  - nextapp/src/lib/projects
  - nextapp/src/lib/collections
  - nextapp/src/lib/objects
  - nextapp/src/lib/model
  - nextapp/src/lib/mocks
  - nextapp/src/lib/utils
  - nextapp/src/types
---

Code: `nextapp/src/lib/`

## Structure of a domain

A domain is a folder such as `nextapp/src/lib/spaces/`:

| File                     | Content                                                                    |
| ------------------------ | -------------------------------------------------------------------------- |
| `model.ts`               | The shape a page gets, e.g. `SpaceOverview`                                |
| `get<Entity>Overview.ts` | Async function the page calls; returns `null` if the entity does not exist (`getSpaceOverview` still throws)         |
| `mockProvider.ts`        | Phase 1 source, reads fixtures from `nextapp/src/lib/mocks/`               |

| Domain        | Function                | Used by                              |
| ------------- | ----------------------- | ------------------------------------ |
| `spaces`      | `getSpaceOverview`      | Space page                           |
| `breadcrumbs` | `getBreadcrumbs`        | All entity pages                     |
| `objects`     | `getObjectOverview`, `saveObjectProperties` | Object page              |
| `collections` | `getCollectionOverview` | Nothing yet                          |
| `projects`    | Mock provider only      | Nothing yet                          |

## Entity model

`nextapp/src/lib/model/OpenBISModel.ts` defines spaces, projects, collections, objects and datasets with the current openBIS terms. `OpenbisPermId` is a branded string, so a code cannot be passed where a permId is expected.

Lists and tables use the base types. For detail pages there are `OpenbisObjectDetail`, `OpenbisCollectionDetail` and `OpenbisDatasetDetail`, which also contain the property values, because the API returns those only on request.

One known gap: the model gives spaces a timestamp permId as well, although in openBIS the code of a space is its permId.

## Mocks

Fixtures are shared by the app and Storybook, so both show the same data. Good fixtures contain the awkward cases too: long names, empty lists, values that do not parse. Storybook pins "now" to 2026-03-01, so choose dates relative to that.

## Helpers

`nextapp/src/lib/utils/` holds small pure functions for dates, user names and entity links. Formatting of property values does not belong there but in `nextapp/src/lib/properties/`.
