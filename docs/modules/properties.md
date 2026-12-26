---
title: Property fields
description: Folder structure of the property fields and codecs, and how to add a data type.
sidebar:
  order: 4
covers:
  - nextapp/src/components/properties
  - nextapp/src/lib/properties
  - nextapp/src/lib/drafts
---

Code: `nextapp/src/components/properties/` (fields), `nextapp/src/lib/properties/` (codecs, validators, formats), `nextapp/src/lib/drafts/` (storage of local drafts)

Read [Property system](../architecture/property-system.md) first for the concept. Decisions and behaviour of every field are in Storybook under [Properties/Introduction](https://cckssr.github.io/NextLaBIS/storybook/?path=/docs/properties-introduction--docs).

## Fields

| Folder        | Data types                                                                                  |
| ------------- | ------------------------------------------------------------------------------------------- |
| `scalar/`     | BOOLEAN, INTEGER, REAL, VARCHAR, MULTILINE_VARCHAR, rich text, HYPERLINK, DATE, TIMESTAMP |
| `structured/` | JSON, XML                                                                                   |
| `reference/`  | CONTROLLEDVOCABULARY, OBJECT, MATERIAL (display only, legacy)                               |
| `base/`       | What several fields use: contract, frame, ids, the hooks below, and the collapsing of long values on small screens |
| `form/`       | `EntityPropertyFields` and `EntityPropertyForm`, their hooks for state, focus, and local draft, the grid of a section, the notes about drafts and changes, and the mapping from property type to field |

Three hooks carry the shared behaviour. Use them instead of writing the logic again:

- `usePropertyShellProps`: the props that every field passes on to `PropertyFieldShell` unchanged, such as label, mode, and the reason for a lock.
- `useDraftPropertyField`: text inputs whose text is not always a valid value while typing.
- `usePropertySelect`: pickers that choose from a list.

## Rich text

`RichTextPropertyField` replaces `MultilineVarcharPropertyField` if the property type has the custom widget `Word Processor` (`isRichTextProperty`). View and editor are [shared components](shared-components.md#rich-text), because descriptions of spaces and projects are rich text as well.

## Property logic

`nextapp/src/lib/properties/` holds the functions behind the fields. `model.ts` and `rawPropertyValue.ts` stay at the top, because everything uses them.

| Folder    | Content                                                                        |
| --------- | ------------------------------------------------------------------------------ |
| `codecs/` | Codec and validator of each data type, and the registry that finds them        |
| `format/` | Text of numbers, dates, and other values; display locale and time zone         |
| `form/`   | Rules of the form: sections, layout, locks, values, local drafts, and saving   |

## Codecs

`<type>Codecs.ts` contains codec and validator of a data type. The syntax checks of the two document types are in `xmlSyntax.ts` and `jsonSyntax.ts`. `rawToFieldState` turns a raw value into what a field needs, including values that do not parse. `displayLocale.ts` decides how numbers and dates are shown, `displayTimeZoneContext.ts` in which time zone timestamps are shown and read; stored values are never localized.

## Form logic

`EntityPropertyFields` in `form/` renders all properties of an entity; its structure is described in [Property fields and the form](../architecture/property-fields-and-form.md#parts-of-the-form). The rules are functions that do not depend on React or a form library:

| Function            | Role                                                                                   |
| ------------------- | -------------------------------------------------------------------------------------- |
| `getPropertyCodec`  | Finds the codec of a property type; `null` if there is no editor for the type  |
| `getPropertyLock`   | Says why a property cannot be edited, or `null`. The only place for this rule          |
| `toFormState`       | Turns the stored values of an entity into the state of its form                        |
| `toPropertyPatch`   | Returns what to write: only what the user changed                                      |
| `findMissingMandatory` | Returns the editable mandatory properties without a value; an invalid stored value counts as a value |
| `groupBySection`    | Groups assignments by section and orders them by ordinal                                |
| `isSamePropertyValue` | Compares two raw values, to detect concurrent changes                                |
| `toDraftEntries`    | Returns the content of the local draft: every unsaved change with the value it is based on |
| `planDraftRestore`  | Compares a found draft with the stored values: what to restore, conflicts, what cannot be applied |

## Local drafts

The concept is described in [Property fields and the form](../architecture/property-fields-and-form.md#local-drafts). To keep drafts for another entity kind, pass a `draftKey` built with `toDraftKey` to `EntityPropertyFields`.

- Raise `PROPERTY_DRAFT_VERSION` when the content of a draft changes; drafts of other versions are ignored.
- `writeDraft` commits its transaction explicitly. Without this, the browser drops a write made while the page is closing.
- Stories share one IndexedDB. A story with a `draftKey` deletes its draft in `beforeEach`.

## Adding a data type

1. Write codec and validator in `nextapp/src/lib/properties/codecs/`. The codec accepts the string and the native JSON form.
2. Build the field around `PropertyFieldShell`, in the folder that matches its behaviour. For typed text, `useDraftPropertyField` returns the props of the shell and the input. Other fields use `usePropertyShellProps`, and pickers `usePropertySelect` as well.
3. Write the stories from the checklist in *Properties/Introduction*.
4. Register the codec in `nextapp/src/lib/properties/codecs/codecRegistry.ts` and the field in `nextapp/src/components/properties/form/PropertyField.client.tsx`.
5. Add a section with the type's decisions and a row in the status table there.
