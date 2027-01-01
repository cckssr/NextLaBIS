---
title: Property system
description: How typed property values travel between openBIS and the form fields.
sidebar:
  order: 3
---

In openBIS, administrators define which properties an entity type has. NextLaBIS therefore cannot hard-code forms: a form is built from the **property assignments** of the entity type, which give each field its data type, label, section and order.

[Property fields and the form](property-fields-and-form.md) explains why it is split this way.

## Three layers

1. **Domain model** (`nextapp/src/lib/properties/`): data types, assignments, raw values. Every data type has a **codec** (raw value ⇄ typed value), a pure function that also checks the value.
2. **Field components** (`nextapp/src/components/properties/`): one per data type, all with the same props (`PropertyFieldProps<T>`) and the same frame (`PropertyFieldShell`).
3. **Form** (`nextapp/src/components/properties/form/`): `EntityPropertyFields` renders the field of each assignment, groups by section and orders by ordinal, sets the mode and validates what concerns the whole entity. Its rules for state, locked properties and saving are in `nextapp/src/lib/properties/`.

```mermaid
flowchart TB
  raw["Raw value<br/>from openBIS"]:::external
  typed["Typed value"]:::state
  field["Property field"]:::ui
  update["Raw value<br/>in the update"]:::external
  invalid["Original text<br/>and error"]:::problem
  raw -->|"codec.parse"| typed
  raw -.->|"does not parse"| invalid
  typed <-->|"value, onChange"| field
  invalid -.->|"shown, can be corrected"| field
  typed -->|"codec.serialize, if changed"| update
```

## Guarantees

- **Nothing stored is lost.** A value that does not parse is shown as it is, together with the error, and stays unchanged until the user edits it.
- **Only changed properties are written.**
- **Empty is `null`.** The UI never writes an empty string.
- **A field checks its own value only.** Mandatory and cross-field checks belong to the form.

## Where the details are

The Storybook page [Properties/Introduction](https://cckssr.github.io/NextLaBIS/storybook/?path=/docs/properties-introduction--docs) (`nextapp/src/components/properties/PropertySystem.mdx`) is the decision log for the property system: the numbered general decisions, one section per data type and the story checklist. It stays there, next to the fields it explains; this page is only the overview.
