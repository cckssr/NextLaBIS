---
title: Glossary
description: Technical meaning of the openBIS and project terms used in code, docs and issues.
---

Technical meaning of the terms used in NextLaBIS code, docs and issues. Written for developers, not end users.

Source for openBIS behaviour: the openBIS V3 JSON-RPC API (`as.dto.*` DTOs, checked against `@openbis/openbis.esm` 6.6.0). Where the API leaves something open, the entry says so.

## Naming rule

openBIS renamed several concepts in its UI but kept the old names in the API. **NextLaBIS uses the current terms everywhere**: in types, enums, variable names, file names, mock data, UI text and docs. The legacy API names appear only in the table below and inside the API adapter (`src/lib/openbis/`), which maps them in both directions.

| NextLaBIS term   | Legacy V3 API name                                      | Don't use in code  |
| ---------------- | ------------------------------------------------------- | ------------------ |
| Object           | `Sample`, entity kind `SAMPLE`, data type `SAMPLE`      | sample             |
| Object type      | `SampleType`                                            | sample type        |
| Collection       | `Experiment`, entity kind `EXPERIMENT`                  | experiment         |
| Collection type  | `ExperimentType`                                        | experiment type    |
| Dataset          | `DataSet`, entity kind `DATA_SET`                       | data set, data_set |
| Dataset type     | `DataSetType`                                           | data set type      |
| `OBJECT` (data type) | `SAMPLE`                                            | `SAMPLE`           |

Domain words that only look similar are fine: a lab "sample" in a type code such as `QUANTUM_DOT_SAMPLE` is user data, not the openBIS concept.

---

## openBIS system and API

- **Application Server (AS)**: the openBIS server that holds all metadata (spaces, projects, collections, objects, dataset metadata, types, properties, users). Serves the V3 API for metadata.
- **Data Store Server (DSS)**: the openBIS server that holds dataset files. A dataset's metadata lives on the AS, its files on one DSS (`dataStore` of the dataset). Has its own V3 API for file listing, upload and download.
- **AFS**: file store of openBIS 7 for files directly on objects and collections, without a dataset. In code: `OpenbisFile`, as for files of a dataset.
- **Server capabilities** (`ServerCapabilities`): what the connected server can do, e.g. array data types or AFS. The UI checks a capability, not a version.
- **Data store**: a DSS as registered in the AS, identified by a code.
- **V3 API**: the current openBIS API, exposed over JSON-RPC by the AS and the DSS. All NextLaBIS access to openBIS goes through it.
- **JSON-RPC**: transport of the V3 API: `POST` with `{ method, params, id, jsonrpc: "2.0" }`. DTOs are JSON objects carrying an `@type` field with the Java class name (e.g. `as.dto.sample.Sample`).
- **DTO**: a data transfer object of the V3 API, named by its Java package (`as.dto.<area>.<Class>`). Read DTOs (e.g. `Sample`), creation DTOs (`SampleCreation`), update DTOs (`SampleUpdate`), id DTOs (`SamplePermId`, `SampleIdentifier`).
- **Session token**: string returned by `login`; the first parameter of every V3 call. Used on the server only.
- **Personal access token**: a token with a name and an end that a user creates, so that a program can sign in as this user without the password. It is used like a session token.
- **Fetch options**: part of a V3 request that says which related data to load with an entity (properties, type, parents, history, …). Anything not requested is absent from the response, not empty.
- **Search criteria**: part of a V3 search request (`search<Entity>s`) that filters entities, e.g. by code, type, property value or registration date.
- **ELN-LIMS**: the electronic lab notebook / LIMS web UI shipped with openBIS. Several conventions NextLaBIS follows (sections, custom widgets, `$`-prefixed internal property codes) come from it. It labels some collections "Experiment" and their objects "Experimental step"; technically they are collections and objects.

## Entities and identification

- **Entity**: any openBIS record with an identity: space, project, collection, object, dataset. In code: `OpenbisEntityKind` (`SPACE | PROJECT | COLLECTION | OBJECT | DATASET`).
- **Entity kind**: which of the entity categories a record belongs to. The API's `EntityKind` covers only the kinds with types and properties (object, collection, dataset, material), under legacy names.
- **Space**: top level of the hierarchy. Groups projects and objects; permissions are typically granted per space. Its permId is its code, not a timestamp permId.
- **Project**: belongs to one space; groups collections (and objects, if the server allows project-level objects).
- **Collection** (API: `Experiment`): belongs to one project; groups objects and datasets. Has a collection type and properties.
- **Object** (API: `Sample`): the main record type: a sample, protocol, instrument, experimental step, …, whatever its object type defines. Belongs to a space, optionally to a project and a collection; a *shared object* belongs to none. Has properties, parents, children, components and datasets.
- **Dataset** (API: `DataSet`): metadata about data. Attached to a collection, an object or both; the files themselves live on a DSS.
- **Dataset kind** (API: `DataSetKind`): `PHYSICAL` (files stored on a DSS), `CONTAINER` (groups other datasets as components, no own files), `LINK` (points to data in an external data management system). In code: `OpenbisDatasetKind`.
- **Material** (legacy): global, typed records outside the space hierarchy (e.g. chemicals). Replaced by objects; still readable through the API and referenced by the `MATERIAL` data type. Not created or edited in NextLaBIS.
- **Code**: user-visible key of an entity, unique within its parent (e.g. object code within its space). Uppercase letters, digits, `_`, `-`, `.`. Can be generated from the type's code prefix.
- **Identifier**: path built from codes: `/SPACE`, `/SPACE/PROJECT`, `/SPACE/PROJECT/COLLECTION`, `/SPACE/OBJECT` or `/SPACE/PROJECT/OBJECT`. Changes when an entity is moved; never use it as a stable key.
- **PermId**: permanent, immutable id. For projects, collections, objects and datasets a timestamp plus counter (`YYYYMMDDHHMMSSmmm-N`, see `OPENBIS_TIMESTAMP_PERMID_REGEX`); for spaces the code. The stable key for routes and references (`OpenbisPermId`).
- **Entity reference** (`EntityRef`): a related entity as kind, permId and code, plus the identifier for display. `undefined` instead of a reference means not loaded, `null` means there is none.
- **TechId**: internal numeric database id some DTOs expose. Not used by NextLaBIS.
- **Registrator / registration date**: person who created the entity and when. Dates arrive as epoch milliseconds.
- **Modifier / modification date**: person who last changed the entity and when.

## Types

- **Entity type**: schema of an entity kind: object type, collection type, dataset type (and the legacy material type). Defines the property assignments, plus kind-specific settings.
- **Object type** (API: `SampleType`): schema of objects. Besides property assignments: generated code prefix and auto-generated codes, `listable`, `showContainer`, `showParents`, `showParentMetadata`, `subcodeUnique`, a validation plugin and `metaData`.
- **Collection type** (API: `ExperimentType`): schema of collections.
- **Dataset type** (API: `DataSetType`): schema of datasets.
- **Generated code prefix**: prefix for codes openBIS generates for new entities of a type (e.g. `QD` → `QD1`, `QD2`).
- **Type group**: named grouping of object types (#66). Not part of the V3 API version checked (6.6.0); its semantics are to be confirmed against a newer server.

## Relationships

- **Parent / child**: directed, many-to-many links between objects (and between datasets), e.g. a precursor is a parent of a batch. Can carry per-link metadata (`parentsRelationships`, `childrenRelationships`).
- **Container / component**: part-of link between objects (an object is a component of one container) and between datasets (container dataset and its components). Component objects get the identifier form `/SPACE/CONTAINER:COMPONENT`.
- **Attachment**: file attached directly to a project, collection or object (not a dataset). Versioned per file name.
- **Tag**: label a person attaches to collections, objects, or datasets for grouping. Only its owner sees it. Not a property.

## Properties

- **Property**: one typed value of an entity, keyed by its property type code. An entity only holds values for the property types assigned to its entity type.
- **Property type** (`PropertyTypeDefinition`): defines a property independent of where it is used: `code`, `label`, `description`, `dataType`, `multiValue`, vocabulary (for `CONTROLLEDVOCABULARY`), object type (for `OBJECT`), XML `schema`, `metaData`, `managedInternally`.
- **Property assignment** (`PropertyAssignment`): a property type assigned to one entity type, with the settings that belong to that use: `mandatory`, `section`, `ordinal`, `showInEditView`, `showRawValueInForms`, `pattern`, `patternType`, `unique`, `plugin`.
- **Property value**: the value an entity holds for a property. See *raw property value* and *typed value*.
- **Mandatory**: the property must have a value when the entity is saved. Checked at form level in NextLaBIS and by the server.
- **Section**: heading under which the property is grouped in forms; assignments without a section form an unnamed group.
- **Ordinal**: display order of an assignment within its entity type, ascending.
- **Show in edit view** (`showInEditView`): when false, the property is not offered in edit forms (it may still be shown in view mode).
- **Show raw value in forms** (`showRawValueInForms`): show the stored value as is (e.g. XML source) instead of a rendered form.
- **Pattern / pattern type**: server-side validation of a value on the assignment. Pattern types (`PropertyPatternType`) as documented for openBIS 7: `NONE`, `PATTERN` (regular expression), `RANGES`, `VALUES`. The API types both as plain strings.
- **Unique**: the value must be unique among entities of that type.
- **Managed internally**: the property type, assignment or vocabulary term belongs to the openBIS internal namespace (e.g. ELN system properties; `$`-prefixed codes before openBIS 7): only the system user changes its definition. Property values are edited like any other.
- **Multi-value** (`multiValue`, openBIS 7): the property holds a list of values of its data type instead of one value. Not the same as the `ARRAY_*` data types; a multi-value `ARRAY_*` property holds a list of lists.
- **Metadata** (`metaData`): free key/value strings on property types, entity types and entities. openBIS uses `custom_widget` here; NextLaBIS reserves it for unit information.
- **Custom widget**: `metaData.custom_widget` on a property type selects a special editor: `Word Processor` (rich text on `MULTILINE_VARCHAR`), `Spreadsheet` (table stored in `XML`).
- **Rich text**: formatted text stored as HTML: `MULTILINE_VARCHAR` properties with the `Word Processor` widget, and the descriptions of spaces and projects.
- **Vocabulary**: named list of terms, the value domain of a `CONTROLLEDVOCABULARY` property type.
- **Vocabulary term**: one allowed value: `code` (stored as the property value), `label` (displayed), `description`, `ordinal`, `official` (false: added by a user, awaiting approval), `managedInternally`.
- **Plugin**: server-side script attached to types or assignments. `PluginType`: `DYNAMIC_PROPERTY` (value computed by the server from other data; read-only in the UI), `MANAGED_PROPERTY` (value and UI controlled by a script), `ENTITY_VALIDATION` (script validating a whole entity on save).
- **Dynamic property**: a property whose assignment has a `DYNAMIC_PROPERTY` plugin. Read-only in NextLaBIS.
- **Semantic annotation**: link to an ontology concept (predicate / descriptor ontology id, version, accession id), attached to an entity type, a property type or a property assignment. See #236.

## Property data types

The data type of a property type. Spelled as in the API (`as.dto.property.DataType`), except `OBJECT`.

- **`INTEGER`**: whole number; a Java `long` on the server (−2^63 to 2^63−1), a `bigint` as typed value.
- **`REAL`**: floating point number; scientific notation allowed.
- **`BOOLEAN`**: true / false. Unset (no value) is a third, distinct state.
- **`VARCHAR`**: single-line text.
- **`MULTILINE_VARCHAR`**: multi-line text; with the `Word Processor` custom widget it holds HTML.
- **`HYPERLINK`**: URL with the scheme `http`, `https` or `ftp`.
- **`DATE`**: calendar date without time.
- **`TIMESTAMP`**: an instant. openBIS accepts any offset, but stores and returns UTC.
- **`CONTROLLEDVOCABULARY`**: one term code of the property type's vocabulary.
- **`OBJECT`** (API: `SAMPLE`): reference to an object, optionally restricted to one object type.
- **`MATERIAL`**: reference to a legacy material.
- **`XML`**: XML document, optionally checked against the property type's `schema`; with the `Spreadsheet` custom widget it stores a table.
- **`JSON`** (openBIS 7): JSON document.
- **`ARRAY_INTEGER`, `ARRAY_REAL`, `ARRAY_STRING`, `ARRAY_TIMESTAMP`** (openBIS 7): an ordered list of integers, reals, strings or timestamps as one value.
- There is **no `ENUM`** data type; enumerations are `CONTROLLEDVOCABULARY`.

## Users and permissions

- **Person** (API: `Person`): a user account: `userId` (login name), `permId`, names, email, home space, active flag. In code: `PersonRef`, the part entities show.
- **Home space**: a person's default space.
- **Role** (API: `Role`): `ADMIN`, `POWER_USER`, `USER`, `OBSERVER`, plus the technical roles `ETL_SERVER` and `DISABLED`. In code: `OpenbisRole`.
- **Role level** (API: `RoleLevel`): scope of a role assignment: `INSTANCE` (whole server), `SPACE` or `PROJECT`.
- **Role assignment** (`OpenbisRoleAssignment`): a role at a level, granted to a person or an authorization group.
- **Authorization group**: a named group of persons that roles can be assigned to.

## Lifecycle

- **Frozen**: an entity locked against changes (`frozen`), and optionally against adding and removing related entities (`frozenForObjects`, `frozenForParents`, `frozenForChildren`, `frozenForComponents`, `frozenForDatasets`, …), and against changes of its own files (`frozenForFiles`; openBIS calls it `immutableDataDate`). The API offers no unfreeze operation.
- **History**: past states of an entity, fetched with the `history` fetch options. Property changes come as `PropertyHistoryEntry` per property (`propertyName`, `propertyValue`, `validFrom`, `validTo`, `author`); relation changes as separate entries (`RelationHistoryEntry`). An entry says from when to when a value or link was there, and who entered it, not who removed it.
- **Archiving status** (API: `ArchivingStatus`, datasets): `AVAILABLE`, `LOCKED`, `ARCHIVED`, `ARCHIVE_PENDING`, `UNARCHIVE_PENDING`, `BACKUP_PENDING`. Only `AVAILABLE` datasets can be read without unarchiving.
- **Deletion / trash**: deleting entities creates a deletion (trash entry); `confirmDeletions` removes them for good, `revertDeletions` restores them.

---

## NextLaBIS architecture

- **Phase**: delivery stage, mapped to a GitHub milestone and label. Phase 1 *Visual-First* (UI, mock data, Storybook; no openBIS calls), Phase 2 *API Integration* (V3 API, auth, real data), Phase 3 *Advanced Features*.
- **Mock provider** (`lib/<domain>/mockProvider.ts`): data source of a domain without openBIS, returning data in the same shape as the API adapter.
- **Mock data** (`lib/mocks/`): fixtures shared by the app and Storybook, so both show the same data.
- **Swap point** (`get<Entity>Overview`): the async server-side function a page calls for its data. It reads a mock provider or the API adapter. Components never change.
- **API adapter** (`lib/openbis/`): the only code that talks to openBIS. Translates DTOs to the NextLaBIS model, including the legacy names (see *Naming rule*).
- **View model**: a shape made for one UI purpose (e.g. `SpaceDisplayData`), derived from the entity model.
- **Server Component**: React component rendered on the server only (`.server.tsx`, or a page / layout). Default for pages and layouts; loads data.
- **Client Component**: React component with `"use client"` (`.client.tsx`), for state, event handlers and browser APIs. Receives data as props.
- **Entity route**: `app/(app)/(entities)/<entityType>/[permId]/page.tsx`; the permId is the route key.

## Property field system

Decisions in Storybook *Properties/Introduction* (`src/components/properties/PropertySystem.mdx`).

- **Raw property value** (`RawPropertyValue`): a value as the API transports it in `properties` (`Serializable`): a string, or a number / boolean (timestamps as epoch ms), lists for `ARRAY_*` and multi-value properties, `null` / absent when unset.
- **Unset**: the property has no value: absent, `null`, `""` or `[]` in raw form, `null` as typed value. NextLaBIS never writes `""`.
- **Typed value**: the parsed value a field edits, e.g. `number` for `REAL`; `null` when unset.
- **Machine format**: the strict text form of a value as openBIS stores it, e.g. numbers with "." as decimal separator and `e` for powers of ten (`1.5e-3`). Codecs write it; raw strings must be in it.
- **Invalid stored value** (`invalidValue`): a raw value that does not parse for its data type (e.g. `"0,87"` in a REAL property). Passed to the field as text with `value = null` and the codec's error, so it is shown and can be corrected instead of being lost.
- **Field state** (`rawToFieldState`): `value`, `invalidValue` and `error` derived from one raw value with a codec; what the form passes to a field.
- **Codec** (`PropertyCodec<T>`): per data type, `parse` (raw → typed, or an error) and `serialize` (typed → raw). Accepts both the string and the native raw form.
- **Property lock** (`getPropertyLock`): why a property cannot be edited (computed by openBIS, managed by a script, hidden in edit forms, legacy MATERIAL, no editor for the type), or `null`. Locked properties are never written.
- **Entity detail** (`OpenbisObjectDetail`, …): an entity loaded with its raw property values (`WithProperties`). The base types used by lists do not have them, as the API returns properties only when requested.
- **Form state** (`PropertyFormState`): typed values and invalid stored values of all properties of an entity, keyed by `propertyFieldKey(code)`.
- **Property patch** (`toPropertyPatch`): the raw values sent on save: only the properties the user changed, `null` to unset one.
- **Field-level validation** (`PropertyValidator<T>`): checks one value's format, range and precision; a pure function used by the field and by the form.
- **Form-level validation**: checks that need the whole entity: mandatory properties, cross-field rules. Done by the form assembly, not by fields.
- **Property field**: the component for one data type (`<Type>PropertyField.client.tsx`), implementing the field contract.
- **Field contract** (`PropertyFieldProps<T>`): props every property field takes: `code`, `label`, `description`, `value`, `onChange`, `onFocus`, `onBlur`, `onValidationChange`, `onInvalidInput`, `mode`, `mandatory`, `readOnly`, `readOnlyReason`, `error`, `hint`, `invalidValue`, `placeholder`, `id`.
- **Property field shell** (`PropertyFieldShell`): the shared frame of every field: label row (label, required marker, description tooltip) and the value area for view and read-only mode.
- **Mode** (`PropertyFieldMode`): `view` (value as text) or `edit` (input). Set for a whole entity at once.
- **Read-only**: in edit mode, a field shown as text with a lock icon instead of an input, e.g. for dynamic properties. See *property lock*.
- **Hint**: input helper text below an input in edit mode. Replaced by the error when there is one.
- **Draft**: the text in a field's input, kept by the field because intermediate texts are not values (`"1."`, `"1e"`). Only a draft that parses reaches `onChange`.
- **Local draft** (`PropertyDraft`): the unsaved changes of an entity's form, kept in the browser (IndexedDB) against a crash. Not the *draft* of a single input, and not stored in openBIS.
- **Draft conflict**: a property that was changed in a local draft and afterwards also in openBIS.
- **Commit**: passing a parsed draft to `onChange`. Typed fields commit on every valid change and rewrite an edited draft in canonical form on blur. Text fields commit the normalized text on every change. Leaving a field without an edit commits nothing, so an invalid stored value stays as stored.
- **Text normalization** (`normalizeTextInput`): what a text field does to typed text before committing it: Unicode NFC (composed characters, so visually equal texts compare equal), edges trimmed, whitespace-only → unset. Stored text is never normalized on read.
- **Property layout** (`PropertyLayout`): how the value of a data type fills a form row: a `line`, a `text` block, `code`, or a `document` over the whole row; one per data type (`PROPERTY_LAYOUT`), `document` for rich text.
- **Field span** (`getFieldSpans`): the columns a field takes in its row, from its layout and the length of its stored value.
- **Minimum width** (`PROPERTY_FIELD_MIN_WIDTH`): the smallest width of a form column; every field must render at it without overflow.
- **Form assembly** (`EntityPropertyFields`): renders an entity's fields from its type's property assignments: section, ordinal, span, mode, form-level validation. State in `usePropertyForm`.
- **Save result** (`PropertySaveResult`): outcome of saving a property patch: success, or errors and conflicts per property and errors for the whole entity.
- **Entity patch** (`EntityPatch`): changes of one entity from all editable parts of its page, sent in one update.

## Storybook and testing

- **Story**: one rendered state of a component in a `<Component>.stories.tsx` file (CSF3). Every story is also an automated test.
- **Play function**: `play` of a story; drives the rendered component with user events and asserts the result.
- **Docs page**: an `.mdx` page in Storybook, such as *Properties/Introduction*.
- **Accessibility check**: axe run on every story; level `todo` reports violations without failing the test.
- **Pinned date**: every story runs with "now" fixed to `2026-03-01T12:00:00Z` (`mockdate`), so relative dates are stable.
