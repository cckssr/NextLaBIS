---
title: Branding
description: Give the app the colours, fonts, and logo of your institution, and keep them through every update.
sidebar:
  order: 10
covers:
  - nextapp/src/lib/branding
---

Code: `nextapp/src/lib/branding/`, `nextapp/src/app/styles/brand.ts`, `nextapp/src/app/api/branding/`

Whoever runs NextLaBIS can change its look without changing its code. The changes are files in a folder of their own, the **branding folder**. The app reads it at runtime and puts it over the default look. No build is needed, and an update of the app does not touch the folder.

## Set it up

1. Create a folder outside the folder of the app, e.g. `/etc/nextlabis/branding`. The app only needs to read it. [Installation](../operation/installation.md#branding) says how to do this with and without Docker.
2. Set the [environment variable](configuration.md) `BRANDING_DIR` to its absolute path and restart the app.
3. Add the files below. Each of them is optional. Later changes only need a reload of the page.

| Place | What may be changed | On an update |
| --- | --- | --- |
| Environment variables | Name, address of openBIS, texts | Stays |
| Branding folder | Everything visual, and a notice to all users | Stays |
| Folder of the app | Nothing | Is replaced |

`examples/branding` in the archive of a release is a complete example to copy. In the repository, it is `nextapp/branding-example/`.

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
| `fontFamily` | Font of all text. From `fonts/`, or installed on the computers of the users |
| `headingFontFamily` | Font of headings, by default `fontFamily` |
| `radius` | Corners: `none`, `xs`, `sm`, `md`, `lg`, or `xl` |

A colour is a hex value, or one value each for the light and the dark scheme. The app derives all shades from it and keeps text readable (contrast of 4.5 : 1, WCAG AA):

- A main button gets black text on a light colour, and white text on a dark one. In the dark scheme it is lightened if it would hardly stand out from the page.
- `accent` is darkened where white marks are on it, e.g. in checkboxes.

**Avoid red for `action`.** The main button would look like deleting or an error. Use it for `accent` instead.

The colours for errors, warnings, and success cannot be set, because they carry a meaning.

## Logo, icon, and fonts

| File | Changes |
| --- | --- |
| `logo.svg` or `logo.png` | Logo in the header and on the login page, 25 to 30 pixels high. A square symbol fits best, because the name of the app (`APP_TITLE`) is next to it |
| `logo-dark.svg` or `logo-dark.png` | Logo for the dark scheme, by default the same |
| `favicon.svg`, `favicon.png`, or `favicon.ico` | Icon in the browser tab |
| `fonts/<Name>.woff2` | Variable font with all weights, for `"fontFamily": "<Name>"` |
| `fonts/<Name>-<weight>.woff2` | One weight, e.g. `Nunito-400.woff2` and `Nunito-700.woff2`; the app uses 400 to 700 |
| `fonts/<Name>-<weight>-italic.woff2` | Its italic style, e.g. `Nunito-400-italic.woff2` |

The app serves the fonts itself. Nothing is loaded from other servers, such as Google Fonts, so no address of a user leaves the institution. The licence of a font must allow its use on a website.

Everyone who can open the login page can read these files, `custom.css`, and the notice. `theme.json` and all other files in the folder are not served.

## `custom.css`

For everything that `theme.json` cannot do, the app loads this file after its own styles. These variables are guaranteed:

| Variable | Changes |
| --- | --- |
| `--mantine-color-body` | Background of the page |
| `--mantine-color-text`, `--mantine-color-dimmed` | Text, and secondary text |
| `--mantine-color-default-border` | Lines, and borders of cards |
| `--app-header-background` | Background of the header |
| `--app-tabs-background` | Background of the row of open pages below the header |
| `--app-navigation-background` | Background of the side navigation |
| `--app-input-border`, `--app-input-focus` | Border of an input, and the ring around the focused one |

They need the selector of a colour scheme, otherwise the default wins:

```css
:root[data-mantine-color-scheme="light"] {
  --app-header-background: #eef6f6;
}
```

The app does not check the contrast of these colours.

`custom.css` in the [example](#set-it-up) sets all of them for both schemes.

All other variables can be changed too, but any update can rename or remove them. The developer tools of the browser list them with their values at the `<html>` element, and [Mantine describes its own](https://mantine.dev/styles/css-variables/) (`--mantine-…`).

Other rules also work without a guarantee. Class names such as `.ZC1QSG_home` are generated and change with the build; names such as `.mantine-Button-root` belong to Mantine.

## Notice to all users

The text in `notice.txt` is shown above every page and on the login page, e.g. for a test system or before maintenance. Line breaks are kept, and HTML is shown as text. Without the file, or with an empty one, there is no notice. The example contains one, so a copy of it shows its text until the file is changed or deleted.

It is a file and not an environment variable, because a change of those needs a restart, which signs out all users ([decision 24](../decisions/0024-keep-browser-sessions-in-memory.md)). Who has the app open sees a change after reloading the page.

## Mistakes

A mistake never takes the app down. An invalid entry is left out, the default takes its place, and the log of the server says what is wrong:

```json
{"level":"warn","message":"Branding: check theme.json","details":{"problems":"\"radius\" must be one of none, xs, sm, md, lg, xl"}}
```

## What an update guarantees

The names of the files, `theme.json`, and the variables listed for `custom.css` stay valid within a major version. A change needs a new major version and a note in the release notes. Only what the file sets is replaced, so improvements of the default look still arrive.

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
- `getBrandFiles` finds the other files. Their addresses, `/api/branding/…`, contain the time of the last change, so browsers keep a file until it changes. The route needs no login and serves only `custom.css` and the names in the table above.
- The example is the test of this guarantee: `brandingExample.test.ts` and the story `BrandingVariables` fail in CI when it no longer works. Such a change needs a major version.
- `global-error.tsx` replaces the root layout and has the default look.

In Storybook, `parameters.brand` gives a story a brand. `App/Theme` has the stories `Branded` (the example) and `BrandedYellow`, which check the contrast.
