---
title: '14. Link entities by permId and tell "not loaded" from "absent"'
description: Relations are references by permId; undefined means not loaded, null means does not exist.
date: 2026-12-24
status: accepted
sidebar:
  order: 14
---

## Context

An identifier such as `/SPACE/PROJECT/CODE` changes when an entity moves. A lookup by the old identifier returns nothing, without an error. The permId never changes. For a relation, the API sends `null` both when it was not requested and when it does not exist. Objects without collection, project or even space are normal, and a dataset belongs to a collection, an object or both ([findings](https://github.com/cckssr/NextLaBIS/blob/feature/api-spike/tools/openbis-spike/analysis/entities.md)).

## Decision

- Relations in the entity model are `EntityRef` values: kind, permId and code, plus the identifier for display. Links, keys and comparisons use only the permId. For spaces it is the code.
- `undefined` means not loaded, `null` means does not exist. The API adapter decides which one applies from the fetch options of the request.

## Consequences

- Components have to handle both cases: a missing collection is shown as "none", a relation that was not loaded is not shown as missing.
- The model has only fields the API has. Objects, collections and datasets have no description; it is a property if the type defines one.
- Breadcrumbs skip levels an entity does not have.
