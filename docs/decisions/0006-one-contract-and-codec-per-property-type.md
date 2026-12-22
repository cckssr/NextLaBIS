---
title: "6. One field contract and one codec per data type"
description: All property fields share the same props; conversion of stored values is separate from the UI.
date: 2026-12-16
status: accepted
sidebar:
  order: 6
---

## Context

Administrators define the properties of an entity type in openBIS, so forms have to be assembled at runtime. openBIS has 17 data types and may send a value as text or in its native JSON form.

## Decision

Each data type has one field component, and all of them take the same props (`PropertyFieldProps<T>`). Fields see typed values only. A codec per data type converts between stored and typed values, and a validator checks a single value. Both are pure functions outside the component.

## Consequences

- The form can treat all fields alike and does not need to know data types.
- Codecs can be tested and reused without the UI, for example for comparing versions.
- A stored value that does not parse is shown and kept instead of being dropped.
- Special editors such as rich text come later as widgets with the same props and must not change the storage format.

Details: [Property system](../architecture/property-system.md).
