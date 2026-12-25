---
title: Entity views
description: The shared frame of entity pages, and the components of the dashboard, the space page and the object page.
sidebar:
  order: 3
covers:
  - nextapp/src/components/entities
  - nextapp/src/components/dashboard
  - nextapp/src/components/spaces
  - nextapp/src/components/objects
---

Code: `nextapp/src/components/entities/`, `nextapp/src/components/dashboard/`, `nextapp/src/components/spaces/`, `nextapp/src/components/objects/`

Each view has its own folder, named after the view. Its components are Server Components unless they need interaction.

Props and states are in [Storybook](https://cckssr.github.io/NextLaBIS/storybook/) under *Entities*, *Dashboard*, *Spaces* and *Objects*.

## Frame of entity pages

`EntityPageLayout` arranges an entity page ([decision 12](../decisions/0012-one-structure-for-all-entity-pages.md)). The page passes breadcrumbs, header and its sections by id; the layout puts them in order.

| Part | Role |
| --- | --- |
| `ENTITY_SECTIONS` in `nextapp/src/lib/entities/entitySections.ts` | Which sections an entity kind can have, and their order |
| `EntityPageLayout` | Regions of the page; order of the sections |
| `EntitySection` | Heading with the number of entries; content, empty state or error |
| `EntityPageNav` | Links to the sections, marks the current one |
| `EntityTable` | Entities listed in a section; the code links to their page |
| `EntityNotFound` | Shown when a page calls `notFound()` |

- **The section id is also its anchor**, e.g. `/object/<permId>#parents`. Headings within a section, such as those of the property form, are passed as `headings` and need ids that are unique on the page.
- **The links stand next to the sections if the page area is at least 860px wide**, otherwise they are hidden. The width of the area counts, not that of the window, because the side navigation takes part of it.
- **A failed section passes `error`**, so it is not mistaken for an empty one.

To add a section, add its id and title to `ENTITY_SECTION_TITLES` and place it in `ENTITY_SECTIONS`.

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

## Object page

`ObjectProperties` connects the [entity form](../architecture/property-fields-and-form.md#parts-of-the-form) to `saveObjectProperties`. Its `key` contains the permId and the modification date, so the form starts over for another object or a newer version. The page renders code and type itself, and passes the sections of the form as `headings` for the links.
