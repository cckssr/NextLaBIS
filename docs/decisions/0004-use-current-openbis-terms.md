---
title: "4. Use the current openBIS terms everywhere"
description: Object, Collection and Dataset in code and UI; only the API adapter knows the legacy names.
date: 2026-12-16
status: accepted
sidebar:
  order: 4
---

## Context

openBIS renamed several concepts in its UI but kept the old names in the API: an object is still a `Sample` there, a collection an `Experiment`.

## Decision

Types, variables, file names, mocks, UI text and documentation use **Object**, **Collection** and **Dataset**. Only the Phase 2 API adapter in `src/lib/openbis/` knows the legacy names and translates in both directions.

## Consequences

- Code and UI speak the same language as users.
- Whoever reads the openBIS API documentation needs the table in the [glossary](../glossary.md#naming-rule).
- A legacy name outside the adapter is a bug.
