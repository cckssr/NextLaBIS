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
| `TopNav`          | Header with the main navigation and the user                               |
| `SideNav`         | Side navigation, container of the tree browser                             |
| `Breadcrumbs`     | Trail from the space down to the current entity                            |

Props and states are in [Storybook](https://cckssr.github.io/NextLaBIS/storybook/) under *Shell*.

Pages that exist are links, not buttons with `router.push`: they open in a new tab, and a page with unsaved changes can stop them (see [Edit mode](entity-views.md#edit-mode-of-entity-pages)).

## Breadcrumbs come from data

An entity URL contains only one id, so the parents cannot be read from the path. Each entity page calls `getBreadcrumbs(kind, id)` on the server and renders `Breadcrumbs` itself; the shell does not know the current entity. An unknown entity gives an empty trail, not an error.
