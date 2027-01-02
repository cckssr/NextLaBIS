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
| `(entities)` | One page per entity              | `/space/[spaceCode]`, `/project/[projectPermId]`, `/collection/[collectionPermId]`, `/object/[objectPermId]`, `/dataset/[datasetPermId]`; for all but spaces also `/history` and `/history/[time]` below it; for collections, objects, and datasets also `/files` with the path of a folder |
| `(misc)`     | Pages that are not entities      | `/dashboard`, `/search`, `/create/object`, `/create/collection`, `/create/project`, `/create/space`, `/create/dataset`, `/settings` with the [pages below it](settings.md#pages), `/user` |

Both groups are in `(app)`, whose layout puts the [app shell](shell.md) around them. Only `/login` is outside. `/api/session` signs in and out, `/api/navigation/*` loads the [navigation tree](shell.md#navigation-tree), `PATCH /api/entities/<kind>/<permId>` saves changes ([edit mode](entity-views.md#edit-mode-of-entity-pages)), `GET /api/entities/<kind>` loads a page of a [long list](entity-views.md#long-lists), `POST /api/entities/<kind>` [creates an entity](entity-views.md#creating-entities), `POST /api/entities/<kind>/<permId>/comments` adds a [comment](entity-views.md#comments), `/api/entities/<kind>/<permId>/freeze`, `/tags`, `/move`, and `/delete`, and `/api/entities/<kind>/places` belong to the [menu of the entity](entity-views.md#actions-for-the-whole-entity), `/api/deletions/restore` and `/api/deletions/delete` restore from the [trash](settings.md#trash) and empty it, `/api/tags` lists the tags of the user, `/api/objects` searches objects to link, also for `OBJECT` properties, `/api/search` [searches entities of every kind](search.md), `/api/search/choices` lists what a [filter](search.md#filters) offers, `/api/files` downloads a [file](entity-views.md#files), receives new ones for objects and collections, and [changes](entity-views.md#folders-and-changes) them, `/api/files/preview` shows an [image](entity-views.md#image-preview), `/api/uploads` receives the files of a [new dataset](entity-views.md#uploading-files), and `/api/branding/*` serves the [logo and fonts](branding.md) of the operator without a login.

`/` redirects to `/dashboard`, `/create` to `/create/object`. The parameters of the pages below `/create` (`type`, `in`, which datasets need, for objects also `parent`, `from`, and `another`) are written by `newEntityHref` in `nextapp/src/lib/utils/entityHref.ts`.

`nextapp/src/app/(app)/not-found.tsx` is shown when a page calls `notFound()`, and for addresses without a page. It names both possible reasons, because openBIS does not distinguish a missing entity from one without access. The `error.tsx` files are described in [Errors and logging](logging.md).

## While a page loads

Each page that loads data has a `loading.tsx`, which shows its outline at once: `EntityPageSkeleton`, `HistorySkeleton`, `NewEntitySkeleton`, `SettingsSkeleton`, or `DashboardSkeleton`. They use the frame of the page itself, so its parts stay in place. All are wrapped in `LoadingPage`, which tells screen readers that the page loads.

- **The status is always 200.** The answer starts before the page has its data, so a missing entity or an error cannot change the status any more. Monitoring must read the [log](logging.md), not the status.
- **Pages that only redirect have none**, such as `/create`, because the redirect would come after the outline.

## Conventions

- **Entities are addressed by permId**, because identifiers change when an entity is moved. Spaces are the exception: their code is their permId.
- **Build links with `entityHref(kind, id)`** from `nextapp/src/lib/utils/entityHref.ts`, so the route structure is defined in one place.
- **The root layout** (`nextapp/src/app/layout.tsx`) loads the Mantine styles, wraps every page in `ThemeProvider` (theme and text colours, see [Styling and theme](../architecture/styling-and-theme.md)), and takes the title and the description of the site from the [configuration](configuration.md). Style imports added there must also be added to `nextapp/.storybook/preview.ts`.

## Adding an entity page

1. Create the domain function and its mock provider ([Data layer](data-layer.md)).
2. Build the components in Storybook.
3. In the page, await `params`, load data and breadcrumbs with `Promise.all`, and pass the results as props. Call `notFound()` if there is no entity.
4. Arrange the page with [`EditableEntityPage`](entity-views.md#frame-of-entity-pages) if the entity has properties, otherwise with `EntityPageLayout`. The object page and the space page are the examples.
5. Add a `loading.tsx` with `EntityPageSkeleton`.
6. Export `generateMetadata`, so the browser tab shows the name or code. The domain functions are cached per request, so calling one again costs nothing.
