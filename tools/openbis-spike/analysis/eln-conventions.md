# ELN conventions

AP8 of the API spike: what the ELN-LIMS web app of openBIS 7.1.0 writes, so that NextLaBIS can write compatible data. Scripts: `npm run eln-create` (`src/elnCreate.ts`, headless Chromium with an API session cookie, captures `captures/eln/create-*.json` + screenshots) and `npm run eln-settings` (`src/elnSettings.ts`, `captures/eln/_settings-summary.json`, `settings-*.json`). Everything the ELN created was deleted again (`create-cleanup.json`).

## Creating entities

Flows on the project page of `/SPIKE_A/SPIKE_PROJ_A`, saved with the ELN defaults (no field changed except NAME of the collection).

| Flow | Code | Write call | Fields sent |
| --- | --- | --- | --- |
| Entry (button "Entry") | `ENTRY1`: `as-eln-lims-api` custom AS service `getNextSequenceForType(sampleTypeCode)` → number, prefixed with the type's code prefix | `executeOperations` with one `CreateSamplesOperation` (V3) | `typeId`, `code`, `spaceId`, `projectId`; **`experimentId: null`** (project-level object, no collection); `properties: {}`: the template text shown in the editor ("New Title / new content") is not saved, no NAME |
| Experimental Step ("Other" → type) | `EXP1` (same service) | same | same: `properties: {}`, no collection |
| Collection, type DEFAULT_EXPERIMENT ("Other" → type) | `SPIKE_PROJ_A_EXP_1`: `as-eln-lims-api` `getNextExperimentCode(projectId)` (projectId = technical id "12") | **V1**: `rmi-query-v1.json` `createReportFromAggregationService("DSS1", "eln-lims-api", { method: "insertExperiment", experimentType, experimentIdentifier, experimentProperties: { NAME }, sessionToken })`, then V1 `listExperiments` | only the properties with a value (`NAME`); the form defaults (`DEFAULT_OBJECT_TYPE`, `DEFAULT_COLLECTION_VIEW`, `SHOW_IN_PROJECT_OVERVIEW`, `FINISHED_FLAG`) are not sent |

After every object save the ELN sends a second `updateSamples` with nothing modified and `executeCustomASService` `trashStorageSamples([])` (storage positions; empty here). It also calls V1 `searchForSamples` and `listDataSetsForSample` to show the new object.

No `createCodes` / `createPermIdStrings` calls, no `XMLCOMMENTS`, no `ANNOTATIONS_STATE`: in 7.1 the ELN does not set hidden internal properties on creation. The `$`-prefixed internal codes of older versions do not exist any more (AP4).

## Settings

| Where | What | Capture |
| --- | --- | --- |
| Object `/ELN_SETTINGS/GENERAL_ELN_SETTINGS` (type `GENERAL_ELN_SETTINGS`) | instance-wide ELN settings in the property `ELN_SETTINGS` (JSON). On this fresh instance the object exists **without any property**: the ELN uses built-in defaults until an admin saves the settings page | `settings-general-eln-settings.json` |
| Person `webAppSettings` | per-user UI state, written by the ELN with **V1** `rmi-general-information-changing-v1.json` `setWebAppSettings({ webAppId: "ELN-LIMS", settings: { "eln-main-browser": <JSON, 33 000 chars>, "eln-layout": "{\"firstColumnWidth\":400}" } })`, 16 times while creating one entry. Read with V3 `getPersons` + `webAppSettings: { "ELN-LIMS": WebAppSettingsFetchOptions { allSettings: true } }`; the key is case-sensitive (`eln-lims` returns nothing) | `settings-person-webAppSettings.json` |
| Spaces | the ELN installs `ELN_SETTINGS`, `DEFAULT_LAB_NOTEBOOK`, `MATERIALS`, `METHODS`, `STORAGE`, `STOCK_CATALOG`, `STOCK_ORDERS`, `PUBLICATIONS` (plus `DEFAULT`) | `_settings-summary.json` |

Relevance for #501–#513: instance settings must be read from `GENERAL_ELN_SETTINGS.ELN_SETTINGS` with a fallback to the ELN defaults when the property is empty; per-user settings of NextLaBIS should use their own `webAppId` (e.g. `NEXTLABIS`) instead of writing into the ELN's 33 KB `eln-main-browser` blob.

## custom_widget (#509)

`metaData.custom_widget` is set on **property types**, not on assignments (0 of 185 assignments have metaData). 19 of 127 property types carry it:

- `Word Processor` (17, all MULTILINE_VARCHAR): `DOCUMENT`, `NOTES`, `PROCEDURE`, `PUBLICATION`, `REFERENCE`, `FOR_WHAT`, `DEFAULT_EXPERIMENT.EXPERIMENTAL_DESCRIPTION/GOALS/RESULTS`, `EXPERIMENTAL_STEP.EXPERIMENTAL_DESCRIPTION/GOALS/RESULTS`, `GENERAL_PROTOCOL.MATERIALS/PROTOCOL_EVALUATION/PROTOCOL_TYPE/TIME_REQUIREMENT`, `PRODUCT.DESCRIPTION`.
- `Spreadsheet` (2, XML): `EXPERIMENTAL_STEP.SPREADSHEET`, `GENERAL_PROTOCOL.SPREADSHEET`.

## Rich-text images (CKEditor file service)

The AS file service still exists in 7.1:

- Upload: `POST /openbis/openbis/file-service/eln-lims?type=Files&sessionID=<token>`, multipart field `upload` → `{ "url": "/openbis/openbis/file-service/eln-lims/3b/a1/4b/<uuid>/<uuid>.png" }`.
- Download: `GET <url>?sessionID=<token>` → the file (`image/png`); without `sessionID` → HTTP 500. The URL alone is not enough to show the image: the HTML stored in a Word Processor property must be rewritten with the current session when rendered, or images break after logout.
- `GET` on the service root: 404. Uploaded files cannot be deleted through this API; two 70-byte PNGs from the probe stay on the instance.
- Limit: `file-server.maximum-file-size-in-MB = 10`.

## Master data installed by the ELN

Besides the SPIKE types of the seed:

- Object types (16): `ENTRY`, `FOLDER`, `EXPERIMENTAL_STEP`, `GENERAL_PROTOCOL`, `GENERAL_ELN_SETTINGS`, `STORAGE`, `STORAGE_POSITION`, `PERSON`, `ORGANIZATION`, `PUBLICATION`, `SUPPLIER`, `PRODUCT`, `REQUEST`, `ORDER`, `SEARCH_QUERY`, `UNKNOWN`.
- Collection types (3): `COLLECTION`, `DEFAULT_EXPERIMENT`, `UNKNOWN`.
- Dataset types (11): `RAW_DATA`, `PROCESSED_DATA`, `ANALYZED_DATA`, `ATTACHMENT`, `OTHER_DATA`, `SOURCE_CODE`, `ANALYSIS_NOTEBOOK`, `PUBLICATION_DATA`, `ELN_PREVIEW`, `FILES`, `UNKNOWN`.
- Vocabularies (11): `DEFAULT_COLLECTION_VIEWS`, `DEFAULT_DATASET_VIEWS`, `DEFAULT_OBJECT_VIEWS`, `ORDER.ORDER_STATUS`, `PRODUCT.CURRENCY`, `STORAGE.STORAGE_VALIDATION_LEVEL`, `STORAGE_FORMAT`, `STORAGE_POSITION.STORAGE_BOX_SIZE`, `SUPPLIER.LANGUAGE`, `SUPPLIER.PREFERRED_ORDER_METHOD`, `WELL.COLOR_ENCODED_ANNOTATIONS`.
- Property types: 102 (of 127; 79 are `managedInternally`).

## NextLaBIS must write like the ELN

| Rule | Evidence |
| --- | --- |
| Object codes: `<type code prefix><n>` from `as-eln-lims-api` `getNextSequenceForType`; collection codes `<PROJECT>_EXP_<n>` from `getNextExperimentCode`. Using the same service keeps the numbering in step with the ELN | `create-entry.json`, `create-collection.json` |
| Entries and Experimental Steps created from a project page belong to the project, without a collection (`experimentId: null`) | `create-entry.json` |
| Send only properties with a value on create; the ELN sends `properties: {}` for an untouched form and only `NAME` for a new collection | `create-*.json` |
| Rich text (Word Processor properties) is HTML; embedded images point to the file service and need `sessionID` to load | `_settings-summary.json` (`fileService`) |
| The editor widget comes from `PropertyType.metaData.custom_widget` (`Word Processor`, `Spreadsheet`) | `settings-property-types.json` |
| Instance settings live in `/ELN_SETTINGS/GENERAL_ELN_SETTINGS` (`ELN_SETTINGS` JSON), may be empty | `settings-general-eln-settings.json` |
| Do not write into the ELN's `ELN-LIMS` web app settings; they are one large JSON per user that the ELN rewrites constantly | `settings-person-webAppSettings.json` |
| On save, send only the changed properties (the ELN sends all of them and overwrites concurrent changes, AP4/AP5) | `save-requests.json` |
| The ELN still uses V1 APIs (aggregation service for collections, `setWebAppSettings`, `searchForSamples`, `listExperiments`). NextLaBIS can create collections with V3 `createExperiments`; whether the ELN's aggregation service does more than that (e.g. default settings) was not visible in the request and is open | `create-collection.json` |
