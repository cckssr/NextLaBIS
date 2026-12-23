---
title: "5. Every component has a story"
description: Stories are workbench, reference and automated test of the UI, enforced by CI.
date: 2026-12-13
status: accepted
sidebar:
  order: 5
---

## Context

Without an API, most states of a component (empty, error, very long text) do not occur in the running app. There were also no automated UI tests.

## Decision

Every component in `nextapp/src/components/` has a `<Name>.stories.tsx` next to it, with one story per meaningful state. CI fails if one is missing and renders all stories in a real browser.

## Consequences

- Storybook is the reference for components. This documentation links there and does not repeat props or states.
- A story is documentation and test at once, so there is only one thing to maintain.
- Helper components need a story too. Logic without UI goes into `.ts` files instead.

See the [Storybook workflow](../workflows/storybook.md).
