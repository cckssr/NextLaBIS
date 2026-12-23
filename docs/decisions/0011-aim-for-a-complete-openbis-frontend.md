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

- The [feature list](../ui-feature-list.md) covers administration too, and its issues stay open before work on them is scheduled.
- Until everything exists, users need the official UI for the rest, which [decision 7](0007-run-alongside-the-openbis-ui.md) makes possible.
- Features outside daily lab work have lower priority, regardless of effort.
