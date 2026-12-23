---
title: Styling and theme
description: Where colours, spacing and styles come from, and the state of dark mode.
sidebar:
  order: 5
---

Styles come from three sources, in this order of preference:

1. **Mantine components and props**, which read the theme.
2. **The theme**, `nextapp/src/app/styles/theme.ts`: palettes, radii, font sizes, headings and component defaults. Changes that apply to all instances of a component belong here.
3. **A CSS module** next to the component, e.g. `nextapp/src/components/properties/shared/PropertyFieldShell.module.css`.

[Decision 3](../decisions/0003-use-mantine-as-the-only-ui-library.md) explains why there is no other CSS framework.

## Pitfalls

- The theme must use plain objects, because a server layout imports it. See [Rendering and data flow](rendering-and-data-flow.md#server-and-client).
- A new Mantine package needs its style import in the root layout and in the [Storybook preview](../workflows/storybook.md#shared-preview).
- `nextapp/src/app/styles/globals.css` is not imported anywhere. Its variables have no effect.

## Dark mode

The app always starts in light mode and has no switch yet. Storybook has one in its toolbar, where components are checked in both schemes. Theme colours and `light-dark()` adapt to the scheme; fixed colours do not.

## Design drafts

The mockups in `docs/images/` show the intended direction, not the current state. The components in Storybook are authoritative.
