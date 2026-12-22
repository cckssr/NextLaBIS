---
title: Styling and theme
description: Where colours, spacing and styles come from, and the state of dark mode.
sidebar:
  order: 4
---

The look of the app has three sources. Use the first one that is sufficient:

1. **Mantine components and props**, which read the theme.
2. **The theme**, `nextapp/src/app/styles/theme.ts`: palettes, radii, font sizes, headings and component defaults. A change that should apply to every button belongs here.
3. **A CSS module** next to the component, e.g. `nextapp/src/components/properties/shared/PropertyFieldShell.module.css`.

[Decision 3](../decisions/0003-use-mantine-as-the-only-ui-library.md) explains why there is no other CSS framework.

## Pitfalls

- The theme must use plain objects, because a server layout imports it. See [Rendering and data flow](rendering-and-data-flow.md#server-and-client).
- A new Mantine package needs its style import in the root layout and in the [Storybook preview](../workflows/storybook.md#shared-preview).
- `nextapp/src/app/styles/globals.css` is not imported anywhere. Its variables have no effect, so do not use them.

## Dark mode

The app always starts in light mode and has no switch yet. Storybook has one in its toolbar, so check new components in both schemes there. Prefer theme colours or `light-dark()` over fixed colours.

## Design drafts

The mockups in `docs/images/` show the intended direction, not the current state. The components in Storybook are authoritative.
