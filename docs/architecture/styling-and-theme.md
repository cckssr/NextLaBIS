---
title: Styling and theme
description: Where colours, spacing and styles come from, and dark mode.
sidebar:
  order: 5
---

Styles come from three sources, in this order of preference:

1. **Mantine components and props**, which read the theme.
2. **The theme**, `nextapp/src/app/styles/theme.ts`: palettes, radii, font sizes, headings and component defaults. Changes that apply to all instances of a component belong here.
   `ThemeProvider` in `nextapp/src/app/styles/theme-provider.client.tsx` passes the theme to Mantine and overrides Mantine CSS variables that the theme object cannot set. It sets the text colours `dimmed`, `danger`, and `warning`, the colour of links, and the text of the variants `filled`, `light`, and `outline`, to a contrast of at least 4.5 : 1 (WCAG AA). The root layout and the Storybook preview both use it. It also applies the colours and fonts of the operator ([Branding](../modules/branding.md)), so a component must not rely on `action` and `primary` being grey.
3. **A CSS module** next to the component, e.g. `nextapp/src/components/properties/base/PropertyFieldShell.module.css`.

[Decision 3](../decisions/0003-use-mantine-as-the-only-ui-library.md) explains why there is no other CSS framework.

The Storybook page `App/Theme` shows all palettes, colours by role, variants with their contrast, fonts, and sizes. It reads them from the theme. The stories `Variants` and `VariantsDark` fail when a variant drops below the contrast.

## Colours by meaning

Components name what a colour means, not the hue:

| Name | Use |
| --- | --- |
| `danger` | Errors and failed actions, e.g. `<Alert color="danger">` or `<Text c="danger">` |
| `warning` | Something the user has to decide or should know |
| `success` | Something the user started has worked, e.g. `<Alert color="success">`; not with `c`, its contrast is too low |
| `dimmed` | Secondary text; also the colour of placeholders |
| `gray` | Neutral icon buttons |

Use these names in `color` and `c`. Mantine does not know `c="error"`: the text would silently keep its default colour. In CSS modules, use `var(--mantine-color-danger-text)` for text and `var(--mantine-color-danger-filled)` for areas.

The filled variants of `warning`, `success`, `gray`, and `teal` are too light for white text; they only colour areas. Text on a colour uses the variant `light`.

Colours that distinguish categories, such as roles in `RightsPill` or the syntax colours of XML, stay with their component. Links get their colour and underline from the `Anchor` defaults of the theme.

Borders of inputs use `--app-input-border`, and their focus ring `--app-input-focus`; both reach a contrast of 3 : 1. The theme sets them for every Mantine input (`nextapp/src/app/styles/inputs.module.css`). Only something that looks like an input without being one, such as the rich text editor, needs them itself.

## Pitfalls

- The theme must use plain objects, because a server layout imports it. Functions such as `cssVariablesResolver` and `variantColorResolver` go into `ThemeProvider`, a Client Component. See [Rendering and data flow](rendering-and-data-flow.md#server-and-client).
- A new Mantine package needs its style import in the root layout and in the [Storybook preview](../workflows/storybook.md#shared-preview).

## Dark mode

Components support a light and a dark scheme and are checked in both with the theme switch in the Storybook toolbar. Theme colours adapt to the scheme; fixed colours do not.

In CSS modules, select the dark scheme with `:global([data-mantine-color-scheme="dark"]) .name`. Do not use `light-dark()` there: the production build rewrites it in a way that does not work with Mantine, and the declaration is lost, while Storybook still shows it. In styles set from TypeScript, such as the theme, it works.

## Emphasis

The app uses little colour on purpose, so that errors, warnings, and unsaved changes stand out.

- The main action (`action`, the default of `Button`) is black in the light scheme and light grey in the dark scheme.
- Categories, such as the roles in `RightsPill`, get soft tints (`--mantine-color-<name>-light`), but not red or orange, which would read as an error or a warning.
- Shadows only mark what floats above the page. The theme gives them to every Mantine popover, which includes menus and pickers. Cards on the page have a border instead.

## Design drafts

The mockups in `docs/images/` show the intended direction, not the current state; only `docs/images/screenshots/` shows the real interface. The components in Storybook are authoritative.
