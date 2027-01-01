---
title: Branding
description: Give the app the colours and fonts of your institution, and keep them through every update.
sidebar:
  order: 10
covers:
  - nextapp/src/lib/branding
---

Code: `nextapp/src/lib/branding/`, `nextapp/src/app/styles/brand.ts`

Whoever runs NextLaBIS can change its look without changing its code. The changes are files in a folder of their own, the **branding folder**. The app reads it at runtime and puts it over the default look. No build is needed, and an update of the app does not touch the folder.

## Set it up

1. Create a folder outside the folder of the app, e.g. `/etc/nextlabis/branding`. The app only needs to read it. [Installation](../operation/installation.md#branding) says how to do this with and without Docker.
2. Set the [environment variable](configuration.md) `BRANDING_DIR` to its absolute path and restart the app.
3. Add the files below. Each of them is optional. Later changes only need a reload of the page.

| Place | What may be changed | On an update |
| --- | --- | --- |
| Environment variables | Name, address of openBIS, texts | Stays |
| Branding folder | Everything visual | Stays |
| Folder of the app | Nothing | Is replaced |

## `theme.json`

```json
{
  "version": 1,
  "colors": {
    "action": "#0b6e6e",
    "accent": { "light": "#0b6e6e", "dark": "#5cc2c2" }
  },
  "fontFamily": "Nunito, sans-serif",
  "headingFontFamily": "Nunito, sans-serif",
  "radius": "sm"
}
```

| Entry | Changes |
| --- | --- |
| `version` | Version of the format, always `1` |
| `colors.action` | Main buttons, and the active page in the header |
| `colors.accent` | What is selected or focused, e.g. checkboxes and the active tab |
| `fontFamily` | Font of all text. It must be installed on the computers of the users |
| `headingFontFamily` | Font of headings, by default `fontFamily` |
| `radius` | Corners: `none`, `xs`, `sm`, `md`, `lg`, or `xl` |

A colour is a hex value, or one value each for the light and the dark scheme. The app derives all shades from it and keeps text readable (contrast of 4.5 : 1, WCAG AA):

- A main button gets black text on a light colour, and white text on a dark one. In the dark scheme it is lightened if it would hardly stand out from the page.
- `accent` is darkened where white marks are on it, e.g. in checkboxes.

**Avoid red for `action`.** The main button would look like deleting or an error. Use it for `accent` instead.

The colours for errors, warnings, and success cannot be set, because they carry a meaning.

## Mistakes

A mistake never takes the app down. An invalid entry is left out, the default takes its place, and the log of the server says what is wrong:

```json
{"level":"warn","message":"Branding: check theme.json","details":{"problems":"\"radius\" must be one of none, xs, sm, md, lg, xl"}}
```

## What an update guarantees

`theme.json` stays valid within a major version. A change of its format needs a new major version and a note in the release notes. Only what the file sets is replaced, so improvements of the default look still arrive.

## How it works

```mermaid
flowchart LR
  file["theme.json"]:::external
  read["readThemeFile<br/>parseThemeFile"]:::logic
  color["createBrandColor"]:::logic
  layout["Root layout"]:::ui
  provider["ThemeProvider"]:::ui
  file --> read --> layout --> provider
  read --> color
```

- `getBrandTheme` reads the file for every request. Its problems are logged once for each content of the file.
- `createBrandColor` calculates hex values on the server. Mantine calculates with palettes itself and cannot do so with `color-mix()`.
- `applyBrand` merges fonts, radius, and palettes into the app theme. `getBrandVariables` sets the CSS variables of the shades, because the default ones are tuned for the grey palettes ([Styling and theme](../architecture/styling-and-theme.md)).
- `global-error.tsx` replaces the root layout and has the default look.

In Storybook, `parameters.brand` gives a story a brand. `App/Theme` has the stories `Branded` and `BrandedYellow`, which check the contrast.
