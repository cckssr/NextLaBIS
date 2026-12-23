# Entities: API vs OpenBISModel.ts

AP3 of the API spike, against openBIS 7.1.0 (Docker, `openbis/openbis-app@sha256:8a6dd07c…`). Model under test: `nextapp/src/lib/model/OpenBISModel.ts` and `nextapp/src/types/openbis.ts` (not changed here). Captures: `captures/read/` (written by `npm run read-entities`), `captures/move/` (`npm run move-test`).

## Findings B1–B10

| Nr. | Finding | Status | Evidence |
| --- | --- | --- | --- |
| B1 | Space uses the code as permId, not the timestamp format | confirmed: `permId` is `{"@type":"as.dto.space.id.SpacePermId","permId":"SPIKE_A"}`; a Space also has a `SpaceTechId` `id` | `space-get-full.json` |
| B2 | Model says `registratedBy`, API says `registrator` | confirmed; also `modifiedBy` vs `modifier`. Both are `Person` DTOs and only filled with a fetch option | `object-search-full.json` |
| B3 | Typo `componets` in `OpenbisDataset` | confirmed from the DTO source: the field is `components` (no dataset instance, see B6) | `api/v3/openbis.esm.js.map` (`as/dto/dataset/DataSet.js`) |
| B4 | Relations as identifier strings; identifiers change on move | confirmed: `project`, `experiment`, `parents`, `children`, `container`, `components` are DTOs (with `permId` and `identifier`) or null; `SAMPLE` property values are permIds. Moving `SPIKE_OBJ_B` to another collection changed its identifier from `/SPIKE_B/SPIKE_PROJ_B/SPIKE_OBJ_B` to `/SPIKE_A/SPIKE_PROJ_A/SPIKE_OBJ_B`; space and project followed the collection; the permId stayed. A `getSamples` with the old identifier returns `{}` without error | `captures/move/1-before.json` … `6-after-move-back.json` |
| B5 | `projectIdentifier` and `collectionIdentifier` required, but objects without collection, project or space exist | confirmed: of 12 objects, 3 have `experiment: null`, 2 `project: null`, 1 `space: null` (`/SPIKE_OBJ_SHARED`) | `object-search-full.json` |
| B6 | `objectIdentifier` required, datasets can hang only on a collection | confirmed on 7.1.0 and 20.10.13.1: a dataset belongs to a collection only (`sample` null), to an object only (`experiment` null if the object has no collection) or to both; for an object in a collection the server fills `experiment` itself. Without any owner the server refuses ("Experiment id and sample id cannot be both null"), and an `experimentId` other than the object's collection is refused. Same for CONTAINER, LINK and PHYSICAL (DSS upload). On 7.1 AFS also accepts a collection permId as file owner | `captures/b6/_summary.json`, `captures/b6/getDataSets-full.json`, `captures-2010/b6/_summary.json`, `captures/b6/afs-collection-owner.json` |
| B7 | `logicalKind` only Physical/Link; API has PHYSICAL, CONTAINER, LINK | confirmed from the DTO source: `DataSetKind` = `PHYSICAL`, `CONTAINER`, `LINK` (upper case) | `as/dto/dataset/DataSetKind.js` in the source map |
| B8 | `OpenBISRole` lower case and without level | confirmed: `RoleAssignment` has `role` (`DISABLED`, `ADMIN`, `USER`, `POWER_USER`, `OBSERVER`, `ETL_SERVER`), `roleLevel` (`INSTANCE`, `SPACE`, `PROJECT`) and `space`/`project`. `getRights` returns a different enum per id (`["UPDATE"]` for USER, `[]` for OBSERVER on an object) and leaves out a `SpacePermId` it was asked for | `roleAssignment-search-full.json`, `as-spike_user-getRights.json`, `as-spike_observer-getRights.json` |
| B9 | Dates as `Date`; JSON probably epoch ms | confirmed: `registrationDate`, `modificationDate`, `immutableDataDate`, history `validFrom` are numbers (epoch ms). Property values of type DATE/TIMESTAMP are strings (`"2026-12-23"`, `"2026-12-23 11:34:56 +0000"`) | `object-search-full.json` |
| B10 | No identifier, no type object, no modifier on Space, no attachments, no history | confirmed for identifier (Project, Experiment, Sample have `identifier`), type (`type` is a full type DTO), attachments (`attachments: []` with fetch option) and history (`history` with `PropertyHistoryEntry`/`RelationHistoryEntry`). Refuted for the Space modifier: the API Space has no `modifier` either, only `modificationDate` | field tables below |

## JSON specifics

- Every DTO carries `@type` (Java class without the `ch.ethz.sis.openbis.generic.asapi.v3.dto` prefix, e.g. `as.dto.sample.Sample`) and a response-unique `@id`.
- Repeated objects are written once; later occurrences are only the `@id` number (e.g. the `admin` Person as `registrator` of all objects after the first, shared fetch options). A number is a reference only where a DTO is expected, so decoding needs to know the positions. `src/decodeRefs.ts` resolves them with an allowlist (fields like `registrator`, `type`, `project`; arrays like `parents`, `tags`, `history`; all fields of fetch options; values of `sampleProperties`) and leaves dates, `techId`, `ordinal` and property values alone. `src/decodeRefs.test.ts` checks it on the object capture and runs it over all read captures (0 dangling references). The result can contain cycles.
- Requests need the same: every typed DTO needs an `@id`, otherwise the server answers "Failed to read method parameter at index n".
- Dates: epoch ms (number). Property values: see `FINDINGS.md` (scalars as strings, arrays typed, timestamps in UTC).
- null vs missing: every DTO field is always present in the JSON. A field that was not fetched is `null`, exactly like a relation that does not exist (`project: null` for an object without project). Only the echoed `fetchOptions` of the DTO tells them apart (`fetchOptions.project` non-null = fetched). Unset properties are missing from the `properties` map, not null.
- `get…` returns a map keyed by the string form of the requested id (identifier, permId, `"COLLECTION (EXPERIMENT)"` for an `EntityTypePermId`); unknown ids are just missing. `search…` returns `{objects, totalCount}`.
- Updates of single fields use `FieldUpdateValue` (`{"@type":"as.dto.common.update.FieldUpdateValue","isModified":true,"value":…}`), lists `ListUpdateValue`/`PropertyAssignmentListUpdateValue` with actions.

## Field tables

"Always present?" means: filled (not null) on every object of the full capture. "Needs fetch option": null in the empty capture, filled in the full one. Fields not set in the test data show as "never filled here".

<!-- fields:start (generated by npm run field-table) -->

### Space

Evidence: `captures/read/space-search-empty.json` (2 objects), `captures/read/space-search-full.json`.

| API field | JSON type | Always present? | Needs fetch option | OpenBISModel.ts | Deviation |
| --- | --- | --- | --- | --- | --- |
| `id` | SpaceTechId | yes | no | — | not in model |
| `permId` | SpacePermId | yes | no | `permId` | API: `SpacePermId`, value = code, not a timestamp permId (B1) |
| `code` | string | yes | no | `code` |  |
| `description` | string | yes | no | `description` |  |
| `frozen` | boolean | yes | no | `frozen` |  |
| `frozenForProjects` | boolean | yes | no | `frozenForProjects` |  |
| `frozenForSamples` | boolean | yes | no | `frozenForObjects` | name differs |
| `registrationDate` | number (epoch ms) | yes | no | `registrationDate` | API: epoch ms (number); model: `Date` |
| `modificationDate` | number (epoch ms) | yes | no | `modificationDate` | API: epoch ms (number); model: `Date` |
| `registrator` | Person | yes | yes | `registratedBy` | name differs; API: Person DTO (needs fetch option) |
| `samples` | Sample[] | yes | yes | — | not in model |
| `projects` | Project[] | yes | yes | — | not in model |

### Project

Evidence: `captures/read/project-search-empty.json` (2 objects), `captures/read/project-search-full.json`.

| API field | JSON type | Always present? | Needs fetch option | OpenBISModel.ts | Deviation |
| --- | --- | --- | --- | --- | --- |
| `permId` | ProjectPermId | yes | no | `permId` | API: object `{permId}`; model: branded string |
| `identifier` | ProjectIdentifier | yes | no | — | not in model |
| `code` | string | yes | no | `code` |  |
| `description` | string | yes | no | `description` |  |
| `frozen` | boolean | yes | no | `frozen` |  |
| `frozenForExperiments` | boolean | yes | no | `frozenForCollections` | name differs |
| `frozenForSamples` | boolean | yes | no | `frozenForObjects` | name differs |
| `registrationDate` | number (epoch ms) | yes | no | `registrationDate` | API: epoch ms (number); model: `Date` |
| `modificationDate` | number (epoch ms) | yes | no | `modificationDate` | API: epoch ms (number); model: `Date` |
| `experiments` | Experiment[] | yes | yes | — | not in model |
| `samples` | Sample[] | yes | yes | — | not in model |
| `history` | RelationHistoryEntry[] | yes | yes | — | not in model |
| `spaceHistory` | null | never filled here | no | — | not in model |
| `experimentsHistory` | null | never filled here | no | — | not in model |
| `samplesHistory` | null | never filled here | no | — | not in model |
| `unknownHistory` | null | never filled here | no | — | not in model |
| `space` | Space | yes | yes | — | not in model |
| `registrator` | Person | yes | yes | `registratedBy` | name differs; API: Person DTO (needs fetch option) |
| `modifier` | Person | yes | yes | `modifiedBy` | name differs; API: Person DTO |
| `leader` | null | never filled here | no | `leader` | API: Person DTO; model: string |
| `attachments` | [] | yes | yes | — | not in model |

### Collection (Experiment)

Evidence: `captures/read/collection-search-empty.json` (2 objects), `captures/read/collection-search-full.json`.

| API field | JSON type | Always present? | Needs fetch option | OpenBISModel.ts | Deviation |
| --- | --- | --- | --- | --- | --- |
| `properties` | map code → value | yes | no | `properties (WithProperties)` | scalars come back as strings |
| `permId` | ExperimentPermId | yes | no | `permId` | API: object `{permId}`; model: branded string |
| `identifier` | ExperimentIdentifier | yes | no | — | not in model |
| `code` | string | yes | no | `code` |  |
| `frozen` | boolean | yes | no | `frozen` |  |
| `frozenForDataSets` | boolean | yes | no | `frozenForDatasets` | name differs (case) |
| `frozenForSamples` | boolean | yes | no | `frozenForObjects` | name differs |
| `registrationDate` | number (epoch ms) | yes | no | `registrationDate` | API: epoch ms (number); model: `Date` |
| `modificationDate` | number (epoch ms) | yes | no | `modificationDate` | API: epoch ms (number); model: `Date` |
| `type` | ExperimentType | yes | yes | `collectionType` | API: ExperimentType DTO; model: code string |
| `project` | Project | yes | yes | `projectIdentifier` | API: Project DTO (needs fetch option); model: identifier string |
| `dataSets` | [] | yes | yes | — | not in model |
| `samples` | Sample[] | yes | yes | — | not in model |
| `history` | RelationHistoryEntry[] | yes | yes | — | not in model |
| `propertiesHistory` | null | never filled here | no | — | not in model |
| `projectHistory` | null | never filled here | no | — | not in model |
| `samplesHistory` | null | never filled here | no | — | not in model |
| `dataSetsHistory` | null | never filled here | no | — | not in model |
| `unknownHistory` | null | never filled here | no | — | not in model |
| `sampleProperties` | object | yes | yes | — | not in model |
| `tags` | Tag[] | yes | yes | `tags` | API: Tag DTO[]; model: string[] |
| `registrator` | Person | yes | yes | `registratedBy` | name differs; API: Person DTO (needs fetch option) |
| `modifier` | Person | yes | yes | `modifiedBy` | name differs; API: Person DTO |
| `attachments` | [] | yes | yes | — | not in model |
| `metaData` | object | yes | no | — | not in model |
| `immutableDataDate` | null | never filled here | no | — | not in model |
| (`description`) | — | — | — | `description` | not returned by the API |

### Object (Sample)

Evidence: `captures/read/object-search-empty.json` (12 objects), `captures/read/object-search-full.json`.

| API field | JSON type | Always present? | Needs fetch option | OpenBISModel.ts | Deviation |
| --- | --- | --- | --- | --- | --- |
| `properties` | map code → value | yes | no | `properties (WithProperties)` | scalars come back as strings |
| `permId` | SamplePermId | yes | no | `permId` | API: object `{permId}`; model: branded string |
| `identifier` | SampleIdentifier | yes | no | — | not in model |
| `code` | string | yes | no | `code` |  |
| `frozen` | boolean | yes | no | `frozen` |  |
| `frozenForComponents` | boolean | yes | no | `frozenForComponents` |  |
| `frozenForChildren` | boolean | yes | no | `frozenForChildren` |  |
| `frozenForParents` | boolean | yes | no | `frozenForParents` |  |
| `frozenForDataSets` | boolean | yes | no | `frozenForDatasets` | name differs (case) |
| `registrationDate` | number (epoch ms) | yes | no | `registrationDate` | API: epoch ms (number); model: `Date` |
| `modificationDate` | number (epoch ms) | yes | no | `modificationDate` | API: epoch ms (number); model: `Date` |
| `type` | SampleType | yes | yes | `objectType` | API: SampleType DTO; model: code string |
| `project` | Project | no (10/12) | yes | `projectIdentifier` | API: Project DTO or null; model: required string (B5) |
| `space` | Space | no (11/12) | yes | — | not in model |
| `experiment` | Experiment | no (9/12) | yes | `collectionIdentifier` | API: Experiment DTO or null; model: required string (B5) |
| `sampleProperties` | object | yes | yes | — | not in model |
| `parents` | Sample[] | yes | yes | `parentsIdentifiers` | API: Sample DTO[]; model: identifier strings (B4) |
| `parentsRelationships` | object | yes | yes | — | not in model |
| `children` | Sample[] | yes | yes | `childrenIdentifiers` | API: Sample DTO[]; model: identifier strings (B4) |
| `childrenRelationships` | object | yes | yes | — | not in model |
| `container` | Sample | no (1/12) | yes | `container` | API: Sample DTO; model: string |
| `components` | Sample[] | yes | yes | `components` | API: Sample DTO[]; model: string[] |
| `dataSets` | [] | yes | yes | — | not in model |
| `history` | RelationHistoryEntry[] \| PropertyHistoryEntry[] | no (11/12) | yes | — | not in model |
| `propertiesHistory` | null | never filled here | no | — | not in model |
| `spaceHistory` | null | never filled here | no | — | not in model |
| `projectHistory` | null | never filled here | no | — | not in model |
| `experimentHistory` | null | never filled here | no | — | not in model |
| `parentsHistory` | null | never filled here | no | — | not in model |
| `childrenHistory` | null | never filled here | no | — | not in model |
| `containerHistory` | null | never filled here | no | — | not in model |
| `componentsHistory` | null | never filled here | no | — | not in model |
| `dataSetsHistory` | null | never filled here | no | — | not in model |
| `unknownHistory` | null | never filled here | no | — | not in model |
| `tags` | Tag[] | yes | yes | `tags` | API: Tag DTO[]; model: string[] |
| `registrator` | Person | yes | yes | `registratedBy` | name differs; API: Person DTO (needs fetch option) |
| `modifier` | Person | yes | yes | `modifiedBy` | name differs; API: Person DTO |
| `attachments` | [] | yes | yes | — | not in model |
| `metaData` | object | yes | no | — | not in model |
| `immutableDataDate` | number (epoch ms) | no (1/12) | no | — | not in model |
| (`description`) | — | — | — | `description` | not returned by the API |

### Dataset (DataSet)

Evidence: `captures/b6/getDataSets-full.json` and `getDataSets-empty.json` (8 datasets of `npm run dataset-ownership`: 4 CONTAINER, 2 LINK, 2 PHYSICAL uploaded through the DSS); the same calls on 20.10.13.1 in `captures-2010/b6/`. `captures/read/dataset-search-*.json` still show 0 datasets (they predate B6).

"Always present?" counts non-null, non-empty values over the 8 datasets. A number instead of a DTO is an `@id` back-reference to a DTO earlier in the response.

| API field | JSON type | Always present? | Needs fetch option | OpenBISModel.ts | Deviation |
| --- | --- | --- | --- | --- | --- |
| `permId` | DataSetPermId DTO | yes | no | `permId` | API: object `{permId}`; model: branded string |
| `code` | string | yes | no | `code` |  |
| `frozen` | boolean | yes | no | `frozen` |  |
| `frozenForChildren` | boolean | yes | no | `frozenForChildren` |  |
| `frozenForParents` | boolean | yes | no | `frozenForParents` |  |
| `frozenForComponents` | boolean | yes | no | `frozenForComponents` |  |
| `frozenForContainers` | boolean | yes | no | `frozenForContainers` |  |
| `accessDate` | number (epoch ms) | yes | no | `accessDate` | API: epoch ms; model: `Date` |
| `measured` | boolean | yes | no | `measured` |  |
| `postRegistered` | boolean | yes | no | `postRegistrationProcessingDone` | name differs |
| `parents` | [] | never filled here | yes | `parentsIdentifiers` | API: DataSet DTO[] |
| `children` | [] | never filled here | yes | `childrenIdentifiers` | API: DataSet DTO[] |
| `containers` | [] | never filled here | yes | `containers` | API: DataSet DTO[]; model: string[] |
| `components` | [] | never filled here | yes | `componets` | typo in model (B3) |
| `physicalData` | PhysicalData DTO | no (2/8) | yes | — | not in model |
| `linkedData` | LinkedData DTO | no (2/8) | yes | — | not in model |
| `tags` | [] | never filled here | yes | `tags` | API: Tag DTO[]; model: string[] |
| `type` | DataSetType DTO, or @id ref | yes | yes | `datasetType` | API: DataSetType DTO; model: code string |
| `kind` | string | yes | no | `logicalKind` | API: PHYSICAL | CONTAINER | LINK; model: Physical | Link (B7) |
| `dataStore` | DataStore DTO, or @id ref | yes | yes | `datastoreCode` | API: DataStore DTO; model: code string |
| `history` | null | never filled here | yes | — | not in model |
| `modificationDate` | number (epoch ms) | yes | no | `modificationDate` | API: epoch ms (number); model: `Date` |
| `modifier` | Person DTO, or @id ref | yes | yes | `modifiedBy` | name differs; API: Person DTO |
| `registrationDate` | number (epoch ms) | yes | no | `registrationDate` | API: epoch ms (number); model: `Date` |
| `registrator` | Person DTO, or @id ref | yes | yes | `registratedBy` | name differs; API: Person DTO (needs fetch option) |
| `experiment` | Experiment DTO, or @id ref | no (5/8) | yes | `collectionIdentifier` | API: Experiment DTO or null; filled by the server when the object is in a collection, null for a dataset of an object without collection |
| `sample` | Sample DTO, or @id ref | no (5/8) | yes | `objectIdentifier` | API: Sample DTO or null; model: required string. B6: null for a dataset of a collection only |
| `sampleProperties` | null | never filled here | yes | — | not in model |
| `dataProducer` | null | never filled here | no | `dataProducedBy` | name differs |
| `dataProductionDate` | null | never filled here | no | `dataProductionDate` | API: epoch ms; model: `Date` |
| `metaData` | object | yes | no (`{}`) | — | not in model; not in 20.10 |
| `properties` | object | yes | yes (7.1: `{}` without it, 20.10: null) | `properties (WithProperties)` |  |
| (`description`) | — | — | — | `description` | not returned by the API |
### Person

Evidence: `captures/read/person-search-empty.json` (6 objects), `captures/read/person-search-full.json`.

| API field | JSON type | Always present? | Needs fetch option | OpenBISModel.ts | Deviation |
| --- | --- | --- | --- | --- | --- |
| `permId` | PersonPermId | yes | no | `userPermId` | API: `PersonPermId` object, value = userId |
| `userId` | string | yes | no | `userId` |  |
| `firstName` | string | yes | no | `firstName` | API: null when unknown; model: optional (undefined) |
| `lastName` | string | yes | no | `lastName` | API: null when unknown; model: optional |
| `email` | string | no (1/6) | no | `email` | API: null when unknown; model: optional |
| `registrationDate` | number (epoch ms) | yes | no | `registrationDate` | API: epoch ms; model: `Date` |
| `active` | boolean | yes | no | — | not in model |
| `space` | null | never filled here | no | `homeSpace` | name differs; API: Space DTO |
| `registrator` | Person | no (5/6) | yes | — | not in model |
| `roleAssignments` | RoleAssignment[] | yes | yes | — | not in model |
| `webAppSettings` | object | yes | yes | — | not in model |
| `expiryDate` | null | never filled here | no | — | not in model |
| `metaData` | object | yes | no | — | not in model |

### Role assignment

Evidence: `captures/read/roleAssignment-search-empty.json` (5 objects), `captures/read/roleAssignment-search-full.json`.

| API field | JSON type | Always present? | Needs fetch option | OpenBISModel.ts | Deviation |
| --- | --- | --- | --- | --- | --- |
| `id` | RoleAssignmentTechId | yes | no | — |  |
| `user` | Person | yes | yes | — |  |
| `authorizationGroup` | null | never filled here | no | — |  |
| `role` | string | yes | no | — |  |
| `roleLevel` | string | yes | no | — |  |
| `space` | Space | no (2/5) | yes | — |  |
| `project` | null | never filled here | no | — |  |
| `registrationDate` | number (epoch ms) | yes | no | — |  |
| `registrator` | Person | yes | yes | — |  |

### Object type (SampleType)

Evidence: `captures/read/objectType-search-empty.json` (2 objects), `captures/read/objectType-search-full.json`.

| API field | JSON type | Always present? | Needs fetch option | OpenBISModel.ts | Deviation |
| --- | --- | --- | --- | --- | --- |
| `permId` | EntityTypePermId | yes | no | — |  |
| `code` | string | yes | no | — |  |
| `description` | string | yes | no | — |  |
| `listable` | boolean | yes | no | — |  |
| `subcodeUnique` | boolean | yes | no | — |  |
| `autoGeneratedCode` | boolean | yes | no | — |  |
| `showContainer` | boolean | yes | no | — |  |
| `showParents` | boolean | yes | no | — |  |
| `showParentMetadata` | boolean | yes | no | — |  |
| `generatedCodePrefix` | string | yes | no | — |  |
| `modificationDate` | number (epoch ms) | yes | no | — |  |
| `propertyAssignments` | PropertyAssignment[] | yes | yes | — |  |
| `semanticAnnotations` | null | never filled here | no | — |  |
| `typeGroupAssignments` | null | never filled here | no | — |  |
| `validationPlugin` | null | never filled here | no | — |  |
| `metaData` | object | yes | no | — |  |
| `managedInternally` | boolean | yes | no | — |  |

### Collection type (ExperimentType)

Evidence: `captures/read/collectionType-search-empty.json` (3 objects), `captures/read/collectionType-search-full.json`.

| API field | JSON type | Always present? | Needs fetch option | OpenBISModel.ts | Deviation |
| --- | --- | --- | --- | --- | --- |
| `permId` | EntityTypePermId | yes | no | — |  |
| `code` | string | yes | no | — |  |
| `description` | string | no (1/3) | no | — |  |
| `modificationDate` | number (epoch ms) | yes | no | — |  |
| `propertyAssignments` | PropertyAssignment[] | yes | yes | — |  |
| `validationPlugin` | Plugin | no (1/3) | yes | — |  |
| `metaData` | object | yes | no | — |  |
| `managedInternally` | boolean | yes | no | — |  |

### Dataset type (DataSetType)

Evidence: `captures/read/datasetType-search-empty.json` (1 objects), `captures/read/datasetType-search-full.json`.

| API field | JSON type | Always present? | Needs fetch option | OpenBISModel.ts | Deviation |
| --- | --- | --- | --- | --- | --- |
| `permId` | EntityTypePermId | yes | no | — |  |
| `code` | string | yes | no | — |  |
| `description` | string | yes | no | — |  |
| `mainDataSetPattern` | null | never filled here | no | — |  |
| `mainDataSetPath` | null | never filled here | no | — |  |
| `disallowDeletion` | boolean | yes | no | — |  |
| `modificationDate` | number (epoch ms) | yes | no | — |  |
| `propertyAssignments` | [] | yes | yes | — |  |
| `validationPlugin` | null | never filled here | no | — |  |
| `metaData` | object | yes | no | — |  |
| `managedInternally` | boolean | yes | no | — |  |

### Property type

Evidence: `captures/read/propertyType-search-empty.json` (23 objects), `captures/read/propertyType-search-full.json`.

| API field | JSON type | Always present? | Needs fetch option | OpenBISModel.ts | Deviation |
| --- | --- | --- | --- | --- | --- |
| `code` | string | yes | no | — |  |
| `permId` | PropertyTypePermId | yes | no | — |  |
| `label` | string | yes | no | — |  |
| `description` | string | yes | no | — |  |
| `managedInternally` | boolean | yes | no | — |  |
| `dataType` | string | yes | no | — |  |
| `vocabulary` | Vocabulary | no (2/23) | yes | — |  |
| `sampleType` | null | never filled here | no | — |  |
| `schema` | null | never filled here | no | — |  |
| `transformation` | null | never filled here | no | — |  |
| `semanticAnnotations` | [] | yes | yes | — |  |
| `registrator` | Person | yes | yes | — |  |
| `registrationDate` | number (epoch ms) | yes | no | — |  |
| `metaData` | object | yes | no | — |  |
| `multiValue` | boolean | yes | no | — |  |

### Vocabulary

Evidence: `captures/read/vocabulary-search-empty.json` (1 objects), `captures/read/vocabulary-search-full.json`.

| API field | JSON type | Always present? | Needs fetch option | OpenBISModel.ts | Deviation |
| --- | --- | --- | --- | --- | --- |
| `code` | string | yes | no | — |  |
| `description` | string | yes | no | — |  |
| `registrationDate` | number (epoch ms) | yes | no | — |  |
| `registrator` | Person | yes | yes | — |  |
| `modificationDate` | number (epoch ms) | yes | no | — |  |
| `managedInternally` | boolean | yes | no | — |  |
| `chosenFromList` | boolean | yes | no | — |  |
| `urlTemplate` | null | never filled here | no | — |  |
| `terms` | VocabularyTerm[] | yes | yes | — |  |

### Tag

Evidence: `captures/read/tag-search-empty.json` (1 objects), `captures/read/tag-search-full.json`.

| API field | JSON type | Always present? | Needs fetch option | OpenBISModel.ts | Deviation |
| --- | --- | --- | --- | --- | --- |
| `permId` | TagPermId | yes | no | — |  |
| `code` | string | yes | no | — |  |
| `description` | string | yes | no | — |  |
| `experiments` | Experiment[] | yes | yes | — |  |
| `samples` | Sample[] | yes | yes | — |  |
| `dataSets` | [] | yes | yes | — |  |
| `registrationDate` | number (epoch ms) | yes | no | — |  |
| `owner` | Person | yes | yes | — |  |
| `private` | boolean | yes | no | — |  |
<!-- fields:end -->
