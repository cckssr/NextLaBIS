---
title: Shared components
description: Components used by several areas, such as tables and collapsible sections, and when a component belongs here.
sidebar:
  order: 5
covers:
  - nextapp/src/components/shared
---

Code: `nextapp/src/components/shared/`

| Component       | Use it for                                                                                      |
| --------------- | ----------------------------------------------------------------------------------------------- |
| `SortableTable` | Every table of entities: sorting, search, column definitions (`ColumnDef`)                      |
| `CollapsibleSection` | Part of a page that its heading opens and closes; `revealInSections` opens it from code |
| `CopyTextButton` | Button that copies a text, e.g. a code or a property value, and confirms it |
| `EntityEdit/`   | Edit mode of an entity page, see [Entity views](entity-views.md#edit-mode-of-entity-pages)      |
| `RightsPill`    | The user's role in a space (admin, power user, user, observer)                                  |
| `TagPill`       | One tag                                                                                         |

Props and states are in [Storybook](https://cckssr.github.io/NextLaBIS/storybook/) under *Shared*.

## When a component belongs here

Move a component to `shared` when a second area needs it, not in advance. A shared component knows nothing about a specific page, takes all data as props and lives in its own folder with styles and stories.

`SortableTable` accepts only strings, numbers and booleans as cell values. Convert dates and users before passing them in, as `EntityTable` does. Its search and sorting are pure functions in `nextapp/src/lib/utils/tableRows.ts`. A column with `linkKey` links its cells to the URL in that field. If the value to show does not sort well, such as a date in the display locale, sort by `key` and show the field in `displayKey`.
