---
title: "7. Run alongside the openBIS UI"
description: NextLaBIS works on the same server and data as the official UI and changes no data structures.
date: 2026-12-19
status: accepted
sidebar:
  order: 7
---

## Context

Labs have years of data in openBIS and cannot switch everybody to a new interface at once.

## Decision

NextLaBIS can be used in parallel with the official openBIS UI on the same server. It introduces no data structures of its own and requires no changes to master data. Existing data stays fully usable.

## Consequences

- Conventions of the ELN-LIMS UI (sections, custom widgets, internal properties, HTML in text properties) are read and written the same way.
- Values that NextLaBIS cannot interpret must survive viewing and saving unchanged.
- Both UIs can change the same entity at the same time. Saving has to take that into account.
- Features that openBIS cannot store are not possible, or only per browser.
