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

| Group        | Content                          | Routes |
| ------------ | -------------------------------- | ------ |
| `(entities)` | One page per entity              | `/space/[spaceCode]`, `/project/[projectPermId]`, `/collection/[collectionPermId]`, `/object/[objectPermId]`, `/dataset/[datasetPermId]` |
| `(misc)`     | Pages that are not entities      | `/dashboard`, `/search`, `/create/object`, `/create/collection`, `/create/project`, `/settings`, `/user` |

Both groups are in `(app)`, whose layout puts the [app shell](shell.md) around them. Only `/login` is outside. `/not-connected` is no address of its own: `nextapp/src/proxy.ts` shows it in place of pages without real data ([Authentication](auth.md)). `/api/session` signs in and out, and `/api/navigation/*` loads the [navigation tree](shell.md#navigation-tree).

`/` redirects to `/dashboard`, `/create` to `/create/object`. The parameters of the pages below `/create` (`type`, `in`, for objects also `from` and `another`) are written by `newEntityHref` in `nextapp/src/lib/utils/entityHref.ts`.

`nextapp/src/app/(app)/not-found.tsx` is shown when a page calls `notFound()`, and for addresses without a page. It names both possible reasons, because openBIS does not distinguish a missing entity from one without access.

## Conventions

- **Entities are addressed by permId**, because identifiers change when an entity is moved. Spaces are the exception: their code is their permId.
- **Build links with `entityHref(kind, id)`** from `nextapp/src/lib/utils/entityHref.ts`, so the route structure is defined in one place.
- **The root layout** (`nextapp/src/app/layout.tsx`) loads the Mantine styles, wraps every page in `ThemeProvider` (theme and text colours, see [Styling and theme](../architecture/styling-and-theme.md)), and takes the title and the description of the site from the [configuration](configuration.md). Style imports added there must also be added to `nextapp/.storybook/preview.ts`.

## Adding an entity page

1. Create the domain function and its mock provider ([Data layer](data-layer.md)).
2. Build the components in Storybook.
3. In the page, await `params`, load data and breadcrumbs with `Promise.all`, and pass the results as props. Call `notFound()` if there is no entity.
4. Arrange the page with [`EditableEntityPage`](entity-views.md#frame-of-entity-pages) if the entity has properties, otherwise with `EntityPageLayout`. The object page and the space page are the examples.
5. Export `generateMetadata`, so the browser tab shows the name or code. The domain functions are cached per request, so calling one again costs nothing.
