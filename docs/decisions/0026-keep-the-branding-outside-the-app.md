---
title: "26. Keep the branding outside the app"
description: Operators change the look with files in a folder of their own, which the app reads at runtime.
date: 2026-12-30
status: accepted
sidebar:
  order: 26
---

## Context

Institutions that run NextLaBIS want their own colours, fonts, and logo. If they change the source code, they need a build of their own and get conflicts with every update.

## Decision

The look is changed with files in a folder outside the app, named by `BRANDING_DIR`. The app reads them at runtime and puts them over the default theme. Their format is versioned and stays valid within a major version. The colours of errors, warnings, and success, and the layout cannot be changed this way.

## Alternatives

- **Changing `theme.ts` in a fork** needs a build and causes conflicts.
- **Environment variables only** are enough for two colours, but not for a logo or fonts.
- **Only a CSS file** leaves shades, the dark scheme, and contrast to the operator, and depends on class names that change with every build.
- **A settings page** needs a place to store settings and administrators, and NextLaBIS has neither. It could later write the same files.

## Consequences

- One build works for every institution.
- An entry of `theme.json` is a public interface: renaming one needs a major version.
- A mistake in the files must not take the app down. Invalid entries are left out and logged.
- Whoever wants a different layout has to maintain a fork.
