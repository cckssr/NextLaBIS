---
title: Styling and theme
description: Where colours, spacing and styles come from, and the state of dark mode.
sidebar:
  order: 5
---

Styles come from three sources, in this order of preference:

1. **Mantine components and props**, which read the theme.
2. **The theme**, `nextapp/src/app/styles/theme.ts`: palettes, radii, font sizes, headings and component defaults. Changes that apply to all instances of a component belong here.
   `ThemeProvider` in `nextapp/src/app/styles/theme-provider.client.tsx` passes the theme to Mantine and overrides Mantine CSS variables that the theme object cannot set. It sets the dimmed and error text colours to a contrast of at least 4.5 : 1 (WCAG AA). The root layout and the Storybook preview both use it; `App/Theme` in Storybook shows the colours.
3. **A CSS module** next to the component, e.g. `nextapp/src/components/properties/shared/PropertyFieldShell.module.css`.

[Decision 3](../decisions/0003-use-mantine-as-the-only-ui-library.md) explains why there is no other CSS framework.

## Pitfalls

- The theme must use plain objects, because a server layout imports it. Functions such as `cssVariablesResolver` go into `ThemeProvider`, a Client Component. See [Rendering and data flow](rendering-and-data-flow.md#server-and-client).
- A new Mantine package needs its style import in the root layout and in the [Storybook preview](../workflows/storybook.md#shared-preview).

## Dark mode

Components support a light and a dark scheme and are checked in both with the theme switch in the Storybook toolbar. Theme colours and `light-dark()` adapt to the scheme; fixed colours do not.

## Design drafts

The mockups in `docs/images/` show the intended direction, not the current state. The components in Storybook are authoritative.
