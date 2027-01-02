---
title: Module map
description: Every source folder, what it is for, and what it may import.
sidebar:
  order: 0
---

All application code is in `nextapp/src/`.

| Folder                                | Purpose                                         | Page                                      |
| ------------------------------------- | ----------------------------------------------- | ----------------------------------------- |
| `nextapp/src/app/`                    | Routes, layouts, theme                          | [Routes](routes.md)                       |
| `nextapp/src/components/shell/`       | App frame: header, tabs, side navigation        | [App shell](shell.md)                     |
| `nextapp/src/components/entities/`    | Frame of every entity page                      | [Entity views](entity-views.md)           |
| `nextapp/src/components/dashboard/`   | Cards of the dashboard                          | [Entity views](entity-views.md)           |
| `nextapp/src/components/search/`      | Search page                                     | [Search](search.md)                       |
| `nextapp/src/components/settings/`    | Settings, and the types of the server           | [Settings](settings.md)                   |
| `nextapp/src/components/auth/`        | Login form                                      | [Authentication](auth.md)                 |
| `nextapp/src/components/properties/`  | One field per openBIS data type, and the form   | [Property fields](properties.md)          |
| `nextapp/src/components/shared/`      | Components used by several areas                | [Shared components](shared-components.md) |
| `nextapp/src/lib/`                    | Data access, model, codecs, mocks, helpers      | [Data layer](data-layer.md)               |
| `nextapp/src/lib/openbis/`            | Calls of the openBIS API                        | [API adapter](openbis.md)                 |
| `nextapp/src/lib/auth/`               | Login and the session of a browser              | [Authentication](auth.md)                 |
| `nextapp/src/lib/search/`             | Search for entities of every kind               | [Search](search.md)                       |
| `nextapp/src/lib/masterdata/`         | Object, collection, dataset, and property types | [Settings](settings.md)                   |
| `nextapp/src/lib/access/`             | Users, groups, and their roles                  | [Settings](settings.md)                   |
| `nextapp/src/lib/eln/`                | Settings of the openBIS ELN                     | [Settings](settings.md#inventory)         |
| `nextapp/src/lib/events/`             | Log of final deletions and freezes              | [Settings](settings.md#log)               |
| `nextapp/src/lib/settings/`           | List of the pages of the settings               | [Settings](settings.md)                   |
| `nextapp/src/lib/config/`             | Settings of a server from the environment       | [Configuration](configuration.md)         |
| `nextapp/src/lib/branding/`           | Look of a server from its branding folder       | [Branding](branding.md)                   |
| `nextapp/src/lib/logging/`            | Log of the server                               | [Errors and logging](logging.md)          |
| `nextapp/src/types/`                  | Older view models, replaced by `src/lib/model/`        | [Data layer](data-layer.md)               |

## Import rules

```mermaid
flowchart LR
  app["app"]:::ui
  stories["*.stories.tsx"]:::outside
  components["components/…"]:::ui
  shared["components/shared"]:::ui
  domains["lib/…<br/>domain functions"]:::logic
  model["lib/model<br/>lib/properties<br/>lib/utils"]:::logic
  mocks["lib/mocks"]:::state
  app --> components & domains
  components --> shared & model
  components -->|save only| domains
  domains --> model & mocks
  stories -.-> components & mocks
```

- `lib` never imports from `components` or `app`.
- `components` import types from `lib/<domain>/model.ts`, but never a `get…` function or a mock. The component that connects the edit mode may import the domain's `save…` function, as `EntityPageEditProvider` does; the login form and the user menu import `signIn` and `signOut`.
- Area folders (`dashboard`, `entities`, …) do not import from each other. What two of them need moves to `shared`. Exception: every entity area may use `properties`.

ESLint enforces these rules with `no-restricted-imports` in `nextapp/eslint.config.mjs` (**CI**). Story files are exempt.

## Folders within an area

An area with more than a few components has a folder for each part of the screen or task, e.g. `shell/header/` and `entities/create/`. Styles, hooks, and helpers are next to the component that uses them. Directly in the area is only what holds the parts together, such as `AppShellContent`, or stands alone. The groups in Storybook follow the folders, except for the property fields.
