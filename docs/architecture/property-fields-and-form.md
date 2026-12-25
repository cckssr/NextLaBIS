---
title: Property fields and the form
description: Separation of codec, field and form; view and edit state of a field; ownership of values.
sidebar:
  order: 4
---

This page describes the abstraction behind the [property system](property-system.md) and the reasons for it. Numbers in brackets refer to the decision log in Storybook, [Properties/Introduction](https://cckssr.github.io/NextLaBIS/storybook/?path=/docs/properties-introduction--docs).

The implementation is in `nextapp/src/lib/properties/` (codecs, validators, form rules) and `nextapp/src/components/properties/` (fields and form).

## Requirements

- Object, collection and dataset types are configured per openBIS instance. The set of properties of an entity is known only at runtime.
- A raw value can arrive as a string or in its native JSON form, and stored values may not parse for their data type.
- Every property has to be displayed, edited and entered for a new entity.

## Separation of concerns

| Layer | Scope | Responsibility | Reason to change |
| --- | --- | --- | --- |
| **Codec** and validator | One data type | Raw value ⇄ typed value; format, range and precision | API or storage format |
| **Field** | One property | Display and input of a typed value | UI of a data type |
| **Form** | One entity | Field selection, order and sections; mode; mandatory check; save | Type configuration, save behaviour |

```mermaid
flowchart TB
  subgraph server["openBIS"]
    direction LR
    assignment["Property assignments<br/>type, label, section, order"]:::external
    raw["Stored values"]:::external
  end
  subgraph form["Form: one entity"]
    direction LR
    formstate["Typed values and errors"]:::state
    rules["Mandatory, locked,<br/>what changed"]:::logic
  end
  subgraph fields["Fields: one property each"]
    direction LR
    real["RealPropertyField"]:::ui
    date["DatePropertyField"]:::ui
    more["…one per data type"]:::ui
  end
  assignment -->|"selects and orders the fields"| form
  raw -->|"codec.parse: raw to typed value"| form
  form -->|"value, mode, error"| fields
  fields -->|"onChange, onValidationChange"| form
```

A field has no access to raw API values or to other properties. The form does not interpret input text that does not parse; it only passes it on to the [local draft](#local-drafts). Codecs are testable without React, and fields can be rendered in Storybook without a form.

## One component per data type

The data types differ in input behaviour: numbers accept two decimal separators and scientific notation, dates use a calendar, references use a search. A generic input would combine these cases in one component, so a change for one type could affect all others. Each data type therefore has its own component [1]. Common behaviour is factored out:

```mermaid
flowchart LR
  subgraph shared["Shared by all fields"]
    contract["Contract<br/>PropertyFieldProps"]:::logic
    shell["Frame<br/>label, value, error"]:::ui
    draft["Typing behaviour<br/>useDraftPropertyField"]:::logic
    select["Picking behaviour<br/>usePropertySelect"]:::logic
  end
  typed["Numbers, dates,<br/>links, JSON, XML"]:::ui
  picked["Vocabulary,<br/>object"]:::ui
  contract --> typed & picked
  shell --> typed & picked
  draft --> typed
  select --> picked
```

| Shared part | Provides |
| --- | --- |
| `PropertyFieldProps<T>` | The controlled contract of all fields: `value`, `onChange`, `mode`, `readOnly`, `mandatory`, `error`, … [2] |
| `PropertyFieldShell` | Label, required marker, description, and the value in view and read-only state |
| `usePropertyShellProps` | The props of the frame that are the same for every data type |
| `useDraftPropertyField` | Draft text, parsing on change, error timing, canonical form on blur [28] |
| `usePropertySelect` | Search, selection and unresolved references of pickers [30] |

The contract is also the extension point for widgets such as rich text or numbers with units. A widget implements the same props, replaces the basis field and does not change the storage format [29].

## View and edit state

A field renders one of three outputs, determined by the props `mode` and `readOnly`:

```mermaid
flowchart LR
  mode{"mode"}
  ro{"readOnly"}
  text["Formatted text<br/>with copy button"]:::ui
  locked["Formatted text<br/>with lock icon"]:::ui
  input["Input<br/>with hint or error"]:::ui
  mode -->|view| text
  mode -->|edit| ro
  ro -->|yes| locked
  ro -->|no| input
```

View and edit are states of one component for these reasons:

- **Stable layout.** Label and value keep their position when the mode changes [6].
- **Consistent formatting.** Display and input format of a data type are defined together. A number copied from view mode is valid input in edit mode.
- **Errors in both states.** An invalid stored value is shown with its error in view mode and is the initial input text in edit mode [9, 23].

`readOnly` is separate from `mode`, because an entity in edit mode can contain locked properties. They are rendered as text with a lock icon, which names the reason, instead of a disabled input, which has low contrast and does not allow copying [4].

An unset property is not a separate state. It is represented by `value = null` in both modes [5].

Trade-off: every field with an input is a Client Component, also when it only displays a value.

### Mode is set per entity

The form sets `mode` for all fields at once, because openBIS and the ELN edit and save an entity as a whole [3]. The fields do not depend on this. Inline editing of single properties would require a different form, but no change to the fields.

## Ownership of values

Validation is split by scope. A field validates its own value; checks that need the whole entity (mandatory properties, detection of changes, permission to save) belong to the form [12]. A value consequently exists in three representations:

```mermaid
flowchart TB
  stored["In openBIS<br/>stored value #quot;1.2#quot;"]:::external
  typed["In the form<br/>typed value 1.2"]:::state
  draft["In the field<br/>draft #quot;1.#quot;"]:::ui
  stored -->|load| typed
  typed -->|value| draft
  draft -->|only if it parses| typed
  typed -->|only if it changed| stored
```

| Representation | Owner | Content | Lifetime |
| --- | --- | --- | --- |
| **Draft** | Field | Input text, including text that is not a value (`1.`, `2026-02-`) | Until the value is changed from outside or the field is remounted |
| **Typed value** | Form | Last valid value, `null` when unset | Until save or discard |
| **Raw value** | openBIS | Stored value | Persistent |

Two rules apply on the way back:

1. A draft reaches the form only if it parses.
2. A typed value is written to openBIS only if it was changed.

### Parts of the form

| Part | Responsibility |
| --- | --- |
| `EntityPropertyFields` | Sections, draft notice, empty fields; an editable part of an entity page |
| `PropertyFieldGrid` | Fields of one section: columns, errors, and the stored value below a changed field |
| `EntityPropertyForm` | The same as a form of its own, with button and bar, e.g. to create an entity |
| `usePropertyForm` | State of the form: typed values, invalid stored values, errors, patch [34] |
| `usePropertyFocus` | Leads to a field, e.g. to the first error, and opens its section [35, 50] |
| `usePropertyDraft` | Writes, finds and deletes the local draft of the form [40] |
| `PropertyField` | The only mapping from property type to field component. Widgets are selected here [29] |

`EntityPropertyFields` receives assignments and raw values. It does not depend on an entity kind, so objects, collections and datasets can use it. Mode, *Save* and *Discard* belong to the [edit mode of the page](../modules/entity-views.md#edit-mode-of-entity-pages), which saves the properties together with the other parts.

### Input sequence

```mermaid
sequenceDiagram
  actor U as User
  participant F as RealPropertyField
  participant S as Form
  U->>F: types "1"
  F->>S: onChange(1)
  U->>F: types "1."
  F->>S: onValidationChange("Enter a number …")
  Note over F,S: Form value stays 1,<br/>saving is blocked
  U->>F: types "1.5"
  F->>S: onValidationChange(null), onChange(1.5)
  U->>F: leaves the field
  Note over F: From here on errors are shown,<br/>valid text is rewritten<br/>in canonical form
```

`onValidationChange` reports an error immediately, so the form can block saving. The field displays the error after the first blur and then updates it on every change [28]. The form does the same for a missing mandatory value: it shows as soon as the user leaves the field [45].

### Save sequence

`EntityEditProvider` runs the sequence, `usePropertyForm` contributes validation and patch; the rules are in `nextapp/src/lib/properties/form/formValues.ts`.

```mermaid
flowchart TB
  save(["Save"]):::ui
  valid{"All input valid,<br/>mandatory<br/>values set?"}
  changed{"Anything<br/>changed?"}
  send["Send only the changed properties"]:::logic
  stop["Stay in edit mode,<br/>show the errors"]:::problem
  done["Back to view mode"]:::ui
  save --> valid
  valid -->|no| stop
  valid -->|yes| changed
  changed -->|no| done
  changed -->|yes| send
  send -->|accepted| done
  send -->|rejected| stop
```

A rejected save keeps the input. Errors are shown at the property, or above the buttons if they concern the entity or a property without an input [36]. A blocked save moves the focus to the first field with an error [35]. While editing, each part reports its changed fields and those with a visible error; the bar counts them and leads to them [46].

The update contains only changed properties [25]. Consequences:

- Invalid stored values remain unchanged unless edited, and do not block saving.
- Locked properties are never written [33].
- Concurrent changes to different properties do not overwrite each other. For the same property the last write wins, because openBIS updates carry no expected version. `isSamePropertyValue` provides the comparison for a check before saving [32]. A save function that detects such a change returns `propertyConflicts`; the field then shows both values, as for a [local draft](#local-drafts).

### Local drafts

Unsaved changes are kept in the browser, so they survive a crash, a reload, or a closed tab [40]. The draft is not sent to openBIS.

```mermaid
flowchart TB
  open(["Open entity"]):::ui
  found{"Draft with<br/>unsaved changes?"}
  ask["Form locked:<br/>restore or discard?"]:::ui
  edit["Edit"]:::ui
  store["Local draft"]:::state
  open --> found
  found -->|no| edit
  found -->|yes| ask
  ask -->|restore| edit
  ask -->|"discard:<br/>delete"| store
  edit -->|"pause in typing,<br/>page hidden or left"| store
  edit -->|"save or discard:<br/>delete"| store
```

- **Content.** Per changed property: data type, the raw value the change is based on, the new raw value, and input that does not parse [41]. Fields report such input through `onInvalidInput`.
- **Restore.** Each property is compared with openBIS through `isSamePropertyValue`. If its value changed there as well, both values are shown at the field. Changes that no longer fit the type configuration are listed as text [43].
- **Lock.** The form is locked until the draft is restored or discarded, so new input cannot overwrite it [42]. Coming back to a [tab](../modules/shell.md#tabs-of-open-pages) with unsaved changes restores them without asking.
- **Key.** Server, user, entity kind and entity [44]. Two tabs with the same entity share one draft; the last write wins.
- **Limits.** Drafts are unencrypted, expire after 30 days and can be deleted by the browser. If the browser refuses to store a draft, the form shows this next to the number of unsaved changes.

A form keeps drafts only if it receives a `draftKey`. The storage is behind `nextapp/src/lib/drafts/draftStore.ts`: IndexedDB, and localStorage for the last write of a page that is being left, because browsers can drop an IndexedDB write at that moment.

### Form library

`@mantine/form` only stores values and errors. Parsing, locks, mandatory check and patch are pure functions in `nextapp/src/lib/properties/` [32]. They have no dependency on React or on the form library and are covered by unit tests.

## Alternatives

| Alternative | Disadvantage |
| --- | --- |
| Generic input with a switch over the data type | Type-specific behaviour is coupled in one component; types cannot be developed or tested in isolation |
| Separate components for display and input | Layout, formatting and error handling are duplicated and can diverge |
| Save per field | One request per property, no common mandatory check, deviates from the ELN |
| Fields operate on raw values | Every field depends on the API format; format changes affect all fields |
| Drafts in the form state | The form depends on the input rules of every data type |

## Extension points

| Change | Location |
| --- | --- |
| Additional raw format | Codec of the data type |
| Input behaviour of one data type | Field component |
| Appearance of labels, view and read-only values | `PropertyFieldShell` |
| New data type | Codec, field and stories, see [Property fields](../modules/properties.md#adding-a-data-type) |
| New reason for a lock | `getPropertyLock` |
| Sections, order, save behaviour | Form |
| Content of a local draft | `nextapp/src/lib/properties/form/propertyDraft.ts` |
