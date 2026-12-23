---
title: Routes
description: The routes in src/app, their groups, and how to add an entity page.
sidebar:
  order: 1
covers:
  - nextapp/src/app
---

Code: `nextapp/src/app/`

## Route groups

Folders in parentheses group routes without appearing in the URL.

| Group        | Routes                                                                                        | State                                     |
| ------------ | --------------------------------------------------------------------------------------------- | ----------------------------------------- |
| `(entities)` | `/space/[spaceCode]`, `/project/[projectPermId]`, `/collection/[collectionPermId]`, `/object/[objectPermId]`, `/dataset/[datasetPermId]` | Space and object properties are built; the others show breadcrumbs and a title |
| `(misc)`     | `/dashboard`, `/inventory`, `/search`, `/create`, `/settings`, `/user`                        | Dashboard is built; the others are placeholders |
| `(dev)`      | `/advancedTable`                                                                              | Table demo, not part of the product       |

`/` redirects to `/dashboard`.

## Conventions

- **Entities are addressed by permId**, because identifiers change when an entity is moved. Spaces are the exception: their code is their permId.
- **Build links with `entityHref(kind, id)`** from `nextapp/src/lib/utils/entityHref.ts`, so the route structure is defined in one place.
- **The root layout** (`nextapp/src/app/layout.tsx`) loads the Mantine styles and the theme and wraps every page in the [app shell](shell.md). Style imports added there must also be added to `nextapp/.storybook/preview.ts`.

## Adding an entity page

1. Create the domain function and its mock provider ([Data layer](data-layer.md)).
2. Build the components in Storybook.
3. In the page, await `params`, load data and breadcrumbs with `Promise.all`, and pass the results as props. Copy the space page as a starting point.
