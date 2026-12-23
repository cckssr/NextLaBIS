---
title: Project status
description: Current phase, state of each area, and known gaps. The only page with time-dependent statements.
---

This page is the only place in the documentation for statements that become outdated as the project grows. All other pages describe structure, responsibilities and rules that are independent of the progress. Plans are in the [epics](epics.md) and their issues.

## Phase

The project is in **Phase 1**. Not part of it: openBIS calls, authentication and `/app/api/*` routes ([decision 2](decisions/0002-build-the-ui-first-with-mock-data.md)). There is no release.

## Areas

| Area | State |
| --- | --- |
| Property fields | One field per data type, except `ARRAY_*`, multi-value and rich text |
| Entity form | Built, used on the object page; unsaved changes are kept in the browser |
| Space page | Built, mock data |
| Object page | Code, type and properties, mock data; saving stores nothing |
| Project, collection, dataset pages | Route, breadcrumbs and title |
| Dashboard | Spaces, mock data |
| Inventory, search, create, settings, user pages | Placeholder |
| API adapter, authentication | Not started |

## Known gaps

A gap is removed from this list in the PR that closes it.

| Gap | Issue |
| --- | --- |
| No field for `ARRAY_*` and multi-value properties; their values are read-only | [#607](https://github.com/cckssr/NextLaBIS/issues/607) |
| No rich text editor for `MULTILINE_VARCHAR` | [#211](https://github.com/cckssr/NextLaBIS/issues/211) |
| Saving does not detect concurrent changes to the same property | [#485](https://github.com/cckssr/NextLaBIS/issues/485) |
| Local drafts of all users share one key per entity, because server and user in the key are mock values; logout does not delete drafts | no issue yet |
| Header buttons other than the dashboard have no function | [#631](https://github.com/cckssr/NextLaBIS/issues/631) |
| Side navigation has no tree | [#103](https://github.com/cckssr/NextLaBIS/issues/103) |
| Search on the dashboard has no function | [#275](https://github.com/cckssr/NextLaBIS/issues/275) |
| Activities on the dashboard: heading only, no activity model | no issue yet |
| Dashboard reads its spaces from a constant in the page and uses the older view model `SpaceDisplayData` | [#603](https://github.com/cckssr/NextLaBIS/issues/603) |
| Buttons in the header of the space page have no function | [#63](https://github.com/cckssr/NextLaBIS/issues/63) |
| No `error.tsx`, `loading.tsx` and `not-found.tsx` | [#29](https://github.com/cckssr/NextLaBIS/issues/29) |
| `getSpaceOverview` throws for an unknown space instead of returning `null`, so the page shows an error instead of a 404 | no issue yet |
| `getCollectionOverview` is unused, and its mock provider compares the permId with a project code | no issue yet |
| The entity model gives spaces a timestamp permId | [#45](https://github.com/cckssr/NextLaBIS/issues/45) |
| No mock data for datasets, so their breadcrumbs are empty | no issue yet |
| No switch for dark mode; the app always starts in light mode | [#568](https://github.com/cckssr/NextLaBIS/issues/568) |
| `@mantine/notifications` is installed but unused | [#494](https://github.com/cckssr/NextLaBIS/issues/494) |
| `nextapp/src/app/styles/globals.css` is not imported anywhere | no issue yet |
| Alias `@/` does not resolve for values in Storybook and its tests; stories use relative imports | no issue yet |
| Hint and error colours of Mantine miss the WCAG AA contrast at 12 px (3.3 : 1) | no issue yet |
| Import rules between modules are not checked by a tool | no issue yet |

## Open decisions

| Topic | Constraint |
| --- | --- |
| Hosting of the app | Requires a Node.js server, because pages render on the server |
| Library for server state in the browser or global client state | Not needed while pages load all data on the server |
