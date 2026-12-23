---
title: "1. Render on the server by default"
description: Pages and layouts are Server Components; client code is limited to interaction.
date: 2026-01-05
status: accepted
sidebar:
  order: 1
---

## Context

NextLaBIS mostly displays data. openBIS access needs a session, and its responses are large and use legacy names.

## Decision

Pages and layouts are Server Components. They load data on the server and pass it down as props. `"use client"` is allowed only in small components that need state, event handlers or browser APIs, never in pages or layouts. The browser never calls openBIS.

## Consequences

- The translation from openBIS responses to the NextLaBIS model happens in one place, on the server.
- Components stay independent of the data source, which [decision 2](0002-build-the-ui-first-with-mock-data.md) relies on.
- Client Components need an own endpoint to write or search (Phase 2).
- Async Server Components cannot be rendered in Storybook, so pages load the data and components stay synchronous.
