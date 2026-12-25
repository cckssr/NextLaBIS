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
| `nextapp/src/components/shell/`       | App frame: header, side navigation, breadcrumbs | [App shell](shell.md)                     |
| `nextapp/src/components/entities/`    | Frame of every entity page                      | [Entity views](entity-views.md)           |
| `nextapp/src/components/dashboard/`   | Cards of the dashboard                          | [Entity views](entity-views.md)           |
| `nextapp/src/components/spaces/`      | Parts of the space page                         | [Entity views](entity-views.md)           |
| `nextapp/src/components/objects/`     | Parts of the object page                        | [Entity views](entity-views.md)           |
| `nextapp/src/components/properties/`  | One field per openBIS data type                 | [Property fields](properties.md)          |
| `nextapp/src/components/shared/`      | Components used by several areas                | [Shared components](shared-components.md) |
| `nextapp/src/lib/`                    | Data access, model, codecs, mocks, helpers      | [Data layer](data-layer.md)               |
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
- `components` import types from `lib/<domain>/model.ts`, but never a `get…` function or a mock. The component that connects the edit mode may import the domain's `save…` function, as `ObjectEditProvider` does.
- Area folders (`dashboard`, `spaces`, …) do not import from each other. What two of them need moves to `shared`. Exception: every entity area may use `properties`.

ESLint enforces these rules with `no-restricted-imports` in `nextapp/eslint.config.mjs` (**CI**). Story files are exempt.
