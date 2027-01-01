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

Code: `nextapp/src/components/properties/` (fields), `nextapp/src/lib/properties/` (codecs, formats, form rules), `nextapp/src/lib/drafts/` (storage of local drafts)

Read [Property system](../architecture/property-system.md) first for the concept. Decisions and behaviour of every field are in Storybook under [Properties/Introduction](https://cckssr.github.io/NextLaBIS/storybook/?path=/docs/properties-introduction--docs).

## Fields

| Folder        | Data types                                                                                  |
| ------------- | ------------------------------------------------------------------------------------------- |
| `scalar/`     | BOOLEAN, INTEGER, REAL, VARCHAR, MULTILINE_VARCHAR, rich text, HYPERLINK, DATE, TIMESTAMP |
| `structured/` | JSON, XML                                                                                   |
| `list/` | `ARRAY_*` and multi-value properties of any type |
| `reference/`  | CONTROLLEDVOCABULARY, OBJECT, MATERIAL (display only, legacy)                               |
| `base/`       | What several fields use, see [Shared by all fields](#shared-by-all-fields)                  |
| `form/`       | The form that puts the fields together, see [Parts of the form](#parts-of-the-form)         |

Each story sits next to its component. The component, hook, and codec of each data type are listed in *Properties/Introduction*. Numbers in brackets below refer to the decisions there.

### Shared by all fields

Three hooks carry the shared behaviour: `usePropertyShellProps`, `useDraftPropertyField`, and `usePropertySelect`. Use them instead of writing the logic again. `useNumericPropertyField` and `useDateTimePropertyField` are thin wrappers around `useDraftPropertyField`.

| File in `base/` | Role |
| --- | --- |
| `PropertyFieldProps.ts` | The controlled contract of all fields: `value`, `onChange`, `mode`, `readOnly`, `mandatory`, `error`, … [2] |
| `PropertyFieldShell.tsx` | Frame: label, required marker, description, and the value in view and read-only state |
| `PropertyDescription.client.tsx` | Info icon with the description; opens when Tab reaches the field (`useDescriptionOnTab`) [8] |
| `propertyFieldIds.ts` | `propertyInputProps`: id, hint, error, and ARIA of the input [17] |
| `usePropertyShellProps.ts` | Props that every field passes on to the frame unchanged, such as label, mode, and the reason for a lock |
| `useDraftPropertyField.ts` | Text inputs whose text is not always a valid value while typing: draft text, parsing on change, error timing, canonical form on blur [28] |
| `usePropertySelect.ts` | Pickers that choose from a list the browser has: search, selection, and unresolved references [30] |
| `afterPointerPress.ts` | Waits for the end of a click before an error moves the layout [45] |
| `SmallScreenSpoiler.client.tsx` | Collapses long text on small screens (MULTILINE_VARCHAR, XML) |

`useObjectSearch` in `reference/` is the counterpart of `usePropertySelect` for objects: the server searches. The pickers for [parents and children](entity-views.md) use it too [30], and `ObjectLinkForm`, which chooses the object for a [link in a rich text](shared-components.md#links-to-objects).

`CopyTextButton` in `components/shared` is the copy button of the frame, of JSON, and of XML [31]. `PropertyDatePopover` in `scalar/` is the calendar button of both date inputs, and of the date filters of the [search](search.md).

### Parts of the form

| File in `form/` | Role |
| --- | --- |
| `EntityPropertyFields.client.tsx` | Sections, draft notice, empty fields; an editable part of an entity page |
| `EntityPropertyForm.client.tsx` | The same as a form of its own, with button and bar, e.g. to create an entity |
| `PropertySections.client.tsx` | The sections with their headings, also for an [earlier state](entity-views.md#state-at-an-earlier-time) |
| `PropertyFieldGrid.client.tsx` | Fields of one section: columns, errors, and the stored value below a changed field |
| `PropertyField.client.tsx` | The only mapping from property type to field component. Widgets are selected here [29] |
| `PropertyChangeNote.client.tsx` | The stored value below a changed field, with *Reset* [36, 46] |
| `PropertyDraftNotice.client.tsx` | Offers a found draft [42] |
| `usePropertyForm.ts` | State of the form: typed values, invalid stored values, errors, patch [34] |
| `usePropertyFocus.ts` | Leads to a field, e.g. to the first error, and opens its section [35, 50] |
| `useFieldLeave.ts` | Tells when the user has left a field [45] |

## Rich text

`RichTextPropertyField` replaces `MultilineVarcharPropertyField` if the property type has the custom widget `Word Processor` (`isRichTextProperty`). View and editor are [shared components](shared-components.md#rich-text), because descriptions of spaces and projects are rich text as well.

## Property logic

`nextapp/src/lib/properties/` holds the functions behind the fields. `model.ts` and `rawPropertyValue.ts` stay at the top, because everything uses them.

| Folder    | Content                                                                        |
| --------- | ------------------------------------------------------------------------------ |
| `codecs/` | Codec of each data type, validators, and the registry that finds the codecs    |
| `format/` | Text of numbers, dates, and other values; display locale and time zone         |
| `form/`   | Rules of the form: sections, layout, locks, values, local drafts, and saving   |

## Codecs

`<type>Codecs.ts` contains the codec of a data type, which also checks the value. A validator exists only where a check is needed without parsing (`validateXml`) or depends on data that the field gets as a prop: `xValidator(…)` builds it, e.g. `vocabularyTermValidator(terms)`. The syntax checks of the two document types are in `xmlSyntax.ts` and `jsonSyntax.ts`. `rawToFieldState` (`form/fieldState.ts`) turns a raw value into what a field needs, including values that do not parse. `displayLocale.ts` decides how numbers and dates are shown, `displayTimeZoneContext.ts` in which time zone timestamps are shown and read; fields get both through `useDisplayLocale` (`displayLocaleContext.ts`) and `useDisplayTimeZone`; stored values are never localized.

## Form logic

The behaviour of the form is described in [Property fields and the form](../architecture/property-fields-and-form.md#ownership-of-values). Its rules are functions that do not depend on React or a form library:

| Function | File | Role |
| --- | --- | --- |
| `getPropertyCodec` | `codecs/codecRegistry.ts` | Finds the codec of a property type; `null` if there is no editor for the type |
| `getPropertyLock` | `form/propertyAccess.ts` | Says why a property cannot be edited, or `null`. The only place for this rule |
| `toFormState` | `form/formValues.ts` | Turns the stored values of an entity into the state of its form |
| `toPropertyPatch` | `form/formValues.ts` | Returns what to write: only what the user changed |
| `findMissingMandatory` | `form/formValues.ts` | Returns the editable mandatory properties without a value; an invalid stored value counts as a value |
| `groupBySection` | `form/formSections.ts` | Groups assignments by section and orders them by ordinal |
| `getFieldSpans` | `form/fieldSpans.ts` | Returns the columns of each field in its row [15] |
| `formatPropertyValue` | `format/formatPropertyValue.ts` | Text of a stored value, for the comparison with a changed field and for the layout |
| `getEntryType`, `getListLayout`, `findListError` | `listProperty.ts` | Type of an entry of a list (`ARRAY_*`, multi-value), how the list is laid out, and which entry has an error |
| `parseNumberList`, `parseLineList` | `format/listText.ts` | Read the text of an array, and tell where in it the wrong entries are |
| `readRepeatedEntries`, `toEntriesText` | `repeatedEntries.ts` | Split the value or draft text of a multi-value field into its entries, and join them again |
| `isSamePropertyValue` | `form/formValues.ts` | Compares two raw values, to detect concurrent changes |
| `toDraftEntries` | `form/propertyDraft.ts` | Returns the content of the local draft: every unsaved change with the value it is based on |
| `PropertySaveResult` (type) | `form/propertySave.ts` | Result of a save, with errors per property and for the entity |
| `planDraftRestore` | `form/propertyDraft.ts` | Compares a found draft with the stored values: what to restore, conflicts, what cannot be applied |

## Local drafts

The concept is described in [Property fields and the form](../architecture/property-fields-and-form.md#local-drafts). To keep drafts for another entity kind, pass a `draftKey` built with `toDraftKey` (`draftKey.ts`) to `EntityPropertyFields`.

- Raise `PROPERTY_DRAFT_VERSION` when the content of a draft changes; drafts of other versions are ignored.
- `writeDraft` (`draftStore.ts`, IndexedDB) commits its transaction explicitly. Without this, the browser drops a write made while the page is closing.
- Stories share one IndexedDB. A story with a `draftKey` deletes its draft in `beforeEach`.

## Adding a data type

1. Write the codec in `nextapp/src/lib/properties/codecs/`. The codec accepts the string and the native JSON form.
2. Build the field around `PropertyFieldShell`, in the folder that matches its behaviour. For typed text, `useDraftPropertyField` returns the props of the shell and the input. Other fields use `usePropertyShellProps`, and pickers `usePropertySelect` as well, or `useObjectSearch` if the server has to search.
3. Write the stories from the checklist in *Properties/Introduction*.
4. Register the codec in `nextapp/src/lib/properties/codecs/codecRegistry.ts` and the field in `nextapp/src/components/properties/form/PropertyField.client.tsx`.
5. Add a section with the type's decisions and a row in its table *Fields*. Remove the gap from [Project status](../status.md).
