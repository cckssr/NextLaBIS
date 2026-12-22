---
title: App shell
description: Header, side navigation and breadcrumbs around every page.
sidebar:
  order: 2
covers:
  - nextapp/src/components/shell
  - nextapp/src/lib/breadcrumbs
---

Code: `nextapp/src/components/shell/`, `nextapp/src/lib/breadcrumbs/`

| Component         | Role                                                                       |
| ----------------- | -------------------------------------------------------------------------- |
| `AppShellLayout`  | Server entry point, used by the root layout. Synchronous, fetches nothing. |
| `AppShellContent` | Holds the open/closed state of the navigation and arranges the parts       |
| `TopNav`          | Header with the main navigation buttons and the user                       |
| `SideNav`         | Placeholder for the tree browser ([#62](https://github.com/cckssr/NextLaBIS/issues/62)) |
| `Breadcrumbs`     | Trail from the space down to the current entity                            |

Props and states are in [Storybook](https://cckssr.github.io/NextLaBIS/storybook/) under *Shell*.

## Breadcrumbs come from data

An entity URL contains only one id, so the parents cannot be read from the path. Each entity page calls `getBreadcrumbs(kind, id)` on the server and renders `Breadcrumbs` itself; the shell does not know the current entity. An unknown entity gives an empty trail, not an error. Datasets have no mocks yet, so their trail is always empty.

## Current limits

Of the header buttons only the dashboard one navigates. The handlers for inventory, search, create and settings in `AppShellContent` are empty.
