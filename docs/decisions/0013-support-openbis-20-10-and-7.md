---
title: "13. Support openBIS 20.10 and 7"
description: The newest 20.10 release and openBIS 7 are supported with one model; differences are server capabilities.
date: 2026-12-24
status: accepted
sidebar:
  order: 13
---

Replaces [decision 8](0008-support-openbis-7-only.md).

## Context

Many labs run the stable line 20.10. The releases 6.x were early access versions of openBIS 7, not another name for 20.10. The API spike compared 20.10.13.1 and 7.1.0 ([findings](https://github.com/cckssr/NextLaBIS/blob/feature/api-spike/tools/openbis-spike/FINDINGS.md)): entities, relations and property values have the same shape. Missing on 20.10 are the data types `JSON` and `ARRAY_*`, multi-value properties, `pattern` and `unique` on assignments, and files directly on objects (AFS). Internal property codes start with `$` there (`$NAME`), on 7 they do not (`NAME`). A 20.10 server ignores unknown fields of a write request without an error.

## Decision

NextLaBIS supports the newest 20.10 release and openBIS 7. Older releases are not supported. There is one entity model for both.

## Consequences

- `ServerCapabilities` says what the connected server can do. Components ask for a capability, never for a version.
- The API adapter detects the version before login and builds write requests per version, because 20.10 drops unknown fields silently.
- Property codes stay as the server returns them. Known internal properties are looked up under both codes.
- `MATERIAL` exists on 20.10 and is shown read-only.
- Changes to the adapter are tested against both versions.

## Alternatives

- **Only openBIS 7** (decision 8): less work in the adapter, but excludes the labs on the stable line.
