---
title: "3. Use Mantine as the only UI library"
description: No Tailwind, shadcn, Radix or second component library in the app.
date: 2026-01-05
status: accepted
sidebar:
  order: 3
---

## Context

The UI needs forms, tables, dates, notifications and dark mode with a small team.

## Decision

The app uses Mantine and `@tabler/icons-react`. Tailwind, shadcn, Radix and other CSS frameworks are not used. Where Mantine is not enough, a component gets a CSS module.

## Consequences

- One theme (`nextapp/src/app/styles/theme.ts`) controls the look of the whole app.
- Accessibility of inputs comes from Mantine and should not be rebuilt around it.
- Major Mantine upgrades affect every component; the stories are the safety net.

The rule covers the app. The documentation site is a separate package and uses Starlight's own styles.
