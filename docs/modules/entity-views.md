---
title: Entity views
description: Components of the dashboard, the space page and the object page, and the pattern for further entity pages.
sidebar:
  order: 3
covers:
  - nextapp/src/components/dashboard
  - nextapp/src/components/spaces
  - nextapp/src/components/objects
---

Code: `nextapp/src/components/dashboard/`, `nextapp/src/components/spaces/`, `nextapp/src/components/objects/`

Each view has its own folder, named after the view. Its components are Server Components unless they need interaction.

Props and states are in [Storybook](https://cckssr.github.io/NextLaBIS/storybook/) under *Dashboard*, *Spaces* and *Objects*.

## Dashboard

| Component                | Role                                                                   |
| ------------------------ | ---------------------------------------------------------------------- |
| `Header`                 | Title and create button                                                |
| `SearchCard`             | Search input                                                           |
| `SpacesOverviewCard`     | List of spaces, limited by `maxSpaceCount`                             |
| `SpaceCard`              | One space: description, counts, tags (extra tags collapse into "+N"), rights; links to the space page |
| `ActivitiesOverviewCard` | Recent activities; `ActivitiesCard` shows one activity |

Views use the entity model from `nextapp/src/lib/model/OpenBISModel.ts`, not the older view models in `nextapp/src/types/openbis.ts`.

## Space page

| Component       | Role                                                               |
| --------------- | ------------------------------------------------------------------ |
| `Header`        | Name, description, actions                                         |
| `MetadataPanel` | Registrator, dates, number of projects                             |
| `ProjectsTable` | Client Component; searchable, sortable projects, built on `SortableTable` |

This is the pattern for project, collection and object pages: a header, a metadata panel and a table of children, fed by one `get<Entity>Overview`.

## Object page

`ObjectProperties` connects the [entity form](../architecture/property-fields-and-form.md#parts-of-the-form) to `saveObjectProperties`. Its `key` contains the permId and the modification date, so the form starts over for another object or a newer version. The page renders code and type itself.
