---
title: "11. Aim for a complete openBIS frontend"
description: The goal is a full alternative to the openBIS UIs; daily lab work comes first, administration later.
date: 2026-12-19
status: accepted
sidebar:
  order: 11
---

## Context

openBIS has separate interfaces for lab work and for administration. NextLaBIS could cover daily lab work only, or replace both.

## Decision

NextLaBIS aims to be a complete alternative, including administration. It is built in stages: daily lab work first, administration later.

## Alternatives

- **Daily lab work only** is much less work, but users would need the official UI for everything else.

## Consequences

- The [feature list](../ui-feature-list.md) covers administration too, and its issues stay open even if nobody works on them yet.
- Until everything exists, users need the official UI for the rest, which [decision 7](0007-run-alongside-the-openbis-ui.md) makes possible.
- Work that does not serve daily lab work waits, even if it is easy.
