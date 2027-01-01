---
title: "8. Support openBIS 7 only"
description: Older openBIS versions are not a target; legacy features are read at most.
date: 2026-12-19
status: superseded
sidebar:
  order: 8
---

Replaced by [decision 13](0013-support-openbis-20-10-and-7.md).

## Context

openBIS 7 adds JSON and array data types and multi-value properties, and removes legacy parts such as materials.

## Decision

NextLaBIS targets openBIS 7. Older versions are not supported.

## Consequences

- No compatibility code for older API versions.
- `MATERIAL` is display only and gets no further work.
- The behaviour assumed so far was checked against the 6.6.0 API package (`@openbis/openbis.esm`) and has to be confirmed on an openBIS 7 server in Phase 2.
