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
- Settings of the ELN are the JSON property `ELN_SETTINGS` of an object in the space `ELN_SETTINGS`. NextLaBIS reads them and may write them through the V3 API in the format of the ELN, but only when a user changes a setting on purpose. Entries it does not know stay unchanged.
- NextLaBIS adds nothing of its own to the ELN settings. The personal web app settings of the ELN (`ELN-LIMS`) are not written.

## Consequences

- The ELN service cleans rich text and refuses embedded base64 images, the V3 API does neither. NextLaBIS does both itself before it writes.
- Collections are created through the V3 API; the result is the same as from the ELN.
- The settings object can be empty; the defaults of the ELN apply then.
- Writing ELN settings requires the right to change that object. As with other data, the settings are loaded again before saving ([decision 15](0015-save-only-changed-properties.md)).
- Personal settings of NextLaBIS go into the web app settings of the user in openBIS, under an id of their own. Settings of NextLaBIS for a whole server have no place in openBIS yet.
