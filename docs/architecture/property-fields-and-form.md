---
title: Property fields and the form
description: Why every data type has its own component with a view and an edit state, and why the form is a separate layer.
sidebar:
  order: 4
---

This page explains the reasoning behind the [property system](property-system.md): what was separated from what, and which problem that solves. The numbers in brackets are the decisions in Storybook under [Properties/Introduction](https://cckssr.github.io/NextLaBIS/storybook/?path=/docs/properties-introduction--docs), which has the details.

Fields and form rules exist. The form component that connects them is in review ([PR 645](https://github.com/cckssr/NextLaBIS/pull/645)).

## The problem

A lab configures its own object types in openBIS. We do not know at build time which properties an object has, how many there are, or in which form a value was stored years ago. The same property also has to work in very different situations: reading a protocol, correcting one number, creating an object from scratch.

Three questions come up for every property, and they change for different reasons:

| Question | Changes when | Answered by |
| --- | --- | --- |
| What does the stored value mean? | openBIS changes its API or format | **Codec** and validator |
| How is one value shown and entered? | we improve the UI of a data type | **Field** |
| Which properties belong together, and may they be saved? | an administrator changes the type, or the user edits | **Form** |

That is why there are three layers instead of one large form component:

```mermaid
flowchart TB
  subgraph server["openBIS"]
    direction LR
    assignment["Property assignments<br/>type, label, section, order"]:::external
    raw["Stored values"]:::external
  end
  subgraph form["Form: knows the entity"]
    direction LR
    formstate["All values and errors"]:::state
    rules["Mandatory, locked,<br/>what changed"]:::logic
  end
  subgraph fields["Fields: know one value"]
    direction LR
    real["RealPropertyField"]:::ui
    date["DatePropertyField"]:::ui
    more["…one per data type"]:::ui
  end
  assignment -->|"which fields, in which order"| form
  raw -->|"codec: text to typed value"| form
  form -->|"value, mode, error"| fields
  fields -->|"onChange, onValidationChange"| form
```

A field never sees openBIS or its neighbours. The form never sees what a user is typing. Each side can be changed, tested and shown in Storybook without the other.

## Why one component per data type

A number, a date and a reference to another object have little in common when you enter them. A number accepts `1,5` and `1.5e-3`, a date needs a calendar, a reference needs a search. One generic input would become a long list of special cases in which every change can break another type.

What the types do share is taken out of the components instead of being repeated:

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

- **The contract** makes fields interchangeable. The form passes the same props to every one of them [1, 2].
- **The frame** makes them look alike: label on top, then the value, then hint or error.
- **Two hooks** make them behave alike [28, 30].

The same contract is the extension point for later: a special editor, such as rich text or a number with units, is another component with the same props. It replaces the plain field without changing the form or the stored format [29].

## Why view and edit are one component

Reading and editing are two **states of the same field**, selected by the prop `mode`. A separate property `readOnly` covers values that cannot be edited although the rest of the form can.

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

Reasons for one component:

- **Nothing jumps.** Label and value stay in the same place when the user presses *Edit* [6].
- **Both states agree.** A number copied from view mode can be pasted into edit mode, because display and parsing belong together.
- **Problems are visible in both.** A stored value that does not parse is shown with its error while reading, and can be corrected while editing [9, 23].
- **A locked value is text, not a disabled input.** Disabled inputs have poor contrast and cannot be copied from [4].

"Empty" is deliberately not a third state. It is the value `null` in either mode [5].

The price: a field is a Client Component even when it only displays a value.

### Why the form sets the mode

The mode is switched for the whole entity, not per field [3]. openBIS and the ELN edit and save an entity as a whole, and one *Save* is easier to understand than many small ones. The fields do not depend on this choice: editing single fields would only need another form.

## Why the form is separate

Some rules cannot be decided by looking at one value: whether a mandatory property is missing, whether anything changed, whether saving is allowed. They belong to the form. Everything a field can decide alone stays in the field [12].

This leads to three places that hold a value, each in its own shape:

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

| | Holds | Lives |
| --- | --- | --- |
| **Draft** in the field | The text in the input, which is often not a value yet: `1.`, `2026-02-` | While the user types |
| **Typed value** in the form | The last valid value of every property | Until save or discard |
| **Stored value** in openBIS | The official value | Permanently |

The two conditions on the way back are the core of the design. Half-typed text never reaches the form, and untouched values never reach openBIS.

### Typing a number

```mermaid
sequenceDiagram
  actor U as User
  participant F as RealPropertyField
  participant S as Form
  U->>F: types "1"
  F->>S: onChange(1)
  U->>F: types "1."
  F->>S: onValidationChange("Enter a number …")
  Note over F,S: The form keeps 1 and knows<br/>that it must not save now
  U->>F: types "1.5"
  F->>S: onValidationChange(null), onChange(1.5)
  U->>F: leaves the field
  Note over F: Only now errors would become visible,<br/>and the text is tidied up
```

The error is reported at once but shown only after the user leaves the field. Nobody wants to read "invalid" in the middle of typing a number [28].

### Saving

_The rules exist in `nextapp/src/lib/properties/formValues.ts`; the form that applies them is in review._

```mermaid
flowchart TB
  save(["Save"]):::ui
  valid{"All input valid,<br/>mandatory<br/>values set?"}
  changed{"Anything<br/>changed?"}
  send["Send only the changed properties"]:::logic
  stop["Stay in edit mode<br/>and show the problem"]:::problem
  done["Back to view mode"]:::ui
  save --> valid
  valid -->|no| stop
  valid -->|yes| changed
  changed -->|no| done
  changed -->|yes| send
  send -->|accepted| done
  send -->|rejected| stop
```

Sending only the changes [25] has three effects:

- An old value we cannot read survives, because nobody touched it.
- Locked properties are never written [33].
- Someone who edits another property in the official UI at the same time does not lose that change. If both change the *same* property, openBIS does not notice. Comparing before saving is prepared (`isSamePropertyValue`) and comes with the API.

Only what the user can fix blocks saving. An invalid value from years ago does not.

### Why the rules are not in the form library

`@mantine/form` stores values and errors. Parsing, locking, the mandatory check and the comparison are plain functions in `nextapp/src/lib/properties/`, without React [32]. They have unit tests, and the library can be replaced without touching the rules.

## Alternatives

| Alternative | Why not |
| --- | --- |
| One generic input with a switch over the data type | All special cases in one place; types cannot be developed or tested alone |
| Separate components for display and editing | Layout, formatting and error handling twice, and they drift apart |
| Every field saves itself | Many requests, no common check of mandatory values, and unlike the ELN |
| Fields work with the raw openBIS text | Every field would need to know API formats, and Phase 2 would touch all of them |
| The form also holds the half-typed text | The form would need to know the input rules of every data type |

## What this means when you change something

| You want to… | Change |
| --- | --- |
| support another stored format | the codec |
| improve how a date is entered | that field |
| change how all labels or errors look | the frame, `PropertyFieldShell` |
| add a data type | codec, field and stories, see [Property fields](../modules/properties.md#adding-a-data-type) |
| lock a property for a new reason | `getPropertyLock` |
| change sections, order or saving | the form |
