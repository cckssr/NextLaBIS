---
title: "16. Write data like the ELN-LIMS UI"
description: Codes, rich text and ELN settings are written the way the official UI does it.
date: 2026-12-24
status: accepted
sidebar:
  order: 16
---

## Context

NextLaBIS runs next to the official UI ([decision 7](0007-run-alongside-the-openbis-ui.md)), so both have to understand what the other one writes. How the ELN-LIMS UI writes was recorded on 20.10 and 7 ([compatibility](https://github.com/cckssr/NextLaBIS/blob/feature/api-spike/tools/openbis-spike/analysis/compatibility-2010.md)).

## Decision

- Codes of new objects come from the services of the ELN (`as-eln-lims-api`; on 20.10 `createCodes` for entries), not from an own scheme.
- Fields with the custom widget `Word Processor` contain HTML. `custom_widget` is read to choose the editor.
- Settings of the ELN are read, never written.

## Consequences

- The ELN service cleans rich text and refuses embedded base64 images, the V3 API does neither. NextLaBIS does both itself before it writes.
- Collections are created through the V3 API; the result is the same as from the ELN.
- Custom fields of NextLaBIS in ELN settings are not possible.
