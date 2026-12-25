---
title: App shell
description: Header, side navigation and breadcrumbs around every page.
sidebar:
  order: 2
covers:
  - nextapp/src/components/shell
  - nextapp/src/lib/breadcrumbs
  - nextapp/src/lib/navigation
---

Code: `nextapp/src/components/shell/`, `nextapp/src/lib/breadcrumbs/`, `nextapp/src/lib/navigation/`

| Component         | Role                                                                       |
| ----------------- | -------------------------------------------------------------------------- |
| `AppShellLayout`  | Server entry point, used by the root layout. Synchronous, fetches nothing. |
| `AppShellContent` | Holds the open/closed state of the navigation and arranges the parts       |
| `TopNav`          | Header with the main navigation buttons and the user                       |
| `SideNav`         | Side navigation, container of the tree browser                             |
| `NavigationTree`  | Tree from the spaces down to the objects                                   |
| `Breadcrumbs`     | Trail from the space down to the current entity                            |

Props and states are in [Storybook](https://cckssr.github.io/NextLaBIS/storybook/) under *Shell*.

## Breadcrumbs come from data

An entity URL contains only one id, so the parents cannot be read from the path. Each entity page calls `getBreadcrumbs(kind, id)` on the server and renders `Breadcrumbs` itself; the shell does not know the current entity. An unknown entity gives an empty trail, not an error.

## Navigation tree

The tree keeps the nesting of openBIS, but no level can push the others out of view:

- **Long levels are shortened.** A level with more than 12 entries shows the first ten and "Show all". That replaces the tree with the full list of this level, with a filter, codes and dates. The entity of the current page is always shown, even if it is further down.
- **The sort order applies to objects only.** Spaces, projects and collections stay sorted by name, so they keep their place. Collections come before the objects next to them.
- **Datasets are not in the tree.** They are listed on the page of their object or collection.

`NavigationTree` gets a function that loads one level (`LoadNavigationChildren` in `lib/navigation/model.ts`) and calls it when a level is opened. Sorting, filter and length are part of the query, because the browser does not have the complete level. `selectNavigationChildren` answers such a query from a complete list.

An object with several parents appears below each of them.
