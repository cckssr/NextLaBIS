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
| The ELN still uses V1 APIs (aggregation service for collections, `setWebAppSettings`, `searchForSamples`, `listExperiments`). NextLaBIS can create collections with V3 `createExperiments`: the aggregation service only creates the collection and sets the sent properties, plus HTML cleaning of rich text (see "Collections: aggregation service vs V3") | `collection/_summary.json` |
| Rich text (Word Processor) values: clean them before writing as the ELN service does (drop `script`, `meta`, `link`, close open tags); never send `data:image/...;base64` images | `collection/_summary.json` |
| TIMESTAMP: show and edit in the browser's zone but write the value as received when the user did not change it; on 20.10 never take a value from the ELN as proof of the zone (see below) | `eln/edit-before-after*.json` |

## Collections: aggregation service vs V3

Script: `npm run collection-compare` (`src/collectionCompare.ts`), run on 7.1 and 20.10 (`captures/collection/`, `captures-2010/collection/`). It creates `SPIKE_COLL_ELNSVC` through the V1 aggregation service exactly as the ELN calls it (`createReportFromAggregationService("DSS1", "eln-lims-api", { method: "insertExperiment", … })`) and `SPIKE_COLL_V3` through V3 `createExperiments`, same type (7.1 `DEFAULT_EXPERIMENT`, 20.10 `COLLECTION`), project and properties, reads both with every fetch option, opens both in the ELN and deletes them.

| Field | Aggregation service | V3 `createExperiments` | Evidence |
| --- | --- | --- | --- |
| Properties sent: `NAME` | stored as sent | same | `_summary.json` (`storedProperties`) |
| Rich text (7.1 `DEFAULT_EXPERIMENT.EXPERIMENTAL_GOALS`, Word Processor) `<p>Rich <b>text<script>…</script></p><p>unclosed <i>tag` | **cleaned**: `<?xml …?><html><head></head><body><p>Rich <b>text</b></p><p>unclosed <i>tag</i></p></body></html>` (script removed, tags closed, wrapped in a full document) | stored verbatim | same |
| Defaults (`DEFAULT_OBJECT_TYPE`, `DEFAULT_COLLECTION_VIEW`, `SHOW_IN_PROJECT_OVERVIEW`, `FINISHED_FLAG`) | not set | not set | same |
| Registrator, modifier, tags, attachments, objects, datasets, `metaData` (7.1), frozen flags, type, project | identical (registrator = session user `admin`) | | `_summary.json` (`comparison`) |
| History | same entries; only the rich text value differs | | `_summary.json` (`history`) |
| ELN view page | no difference in the page text | | `eln-view-eln.png`, `eln-view-v3.png`, `elnViewDiff` |
| 20.10 (`COLLECTION`, only `$NAME`) | no difference at all | | `captures-2010/collection/_summary.json` |

Source (read in the containers, not copied): `insertUpdateExperiment` in `core-plugins/eln-lims/src/dss/reporting-plugins/eln-lims-api/script.py` (7.1, lines 852–868; 20.10: `eln-lims/1/…`, lines 845–861) calls `tr.createNewExperiment(identifier, type)` and `setPropertyValue` for every sent property. `getPropertyValue` (7.1 line 172) turns `""` into `null`, joins list values of multi-value properties as JSON and calls `updateIfIsPropertyRichText`, which rejects `data:image/…;base64` images ("Base64 Image detected, please upload images using the upload form.") and runs HtmlCleaner with `setPruneTags("meta, link, script")` on Word Processor properties. Nothing else is created.

Conclusion: NextLaBIS can create collections with V3 only. It must send the `NAME` (`$NAME` on 20.10) and the properties the user filled, and clean rich text HTML the same way (prune `script`/`meta`/`link`, well-formed markup, no base64 images). The collection code comes from `as-eln-lims-api` `getNextExperimentCode` (both versions).

## openBIS 20.10

Run on 20.10.13.1 (`OPENBIS_TARGET=20.10`, ELN on `http://localhost:18080`, browser zone `Europe/Berlin`): `npm run eln-create`, `npm run eln-capture`, `ELN_TOUCH_TIMESTAMP=1 npm run eln-capture`. The 7.1 edit captures were recorded again with the same script (Europe/Berlin). Captures under `captures-2010/eln/` and `captures/eln/`.

| Question | 20.10.13.1 (run) | 7.1.0 (run) | Evidence |
| --- | --- | --- | --- |
| Entry from the project page: write call | V3 `executeOperations` / `CreateSamplesOperation` | same | `create-entry.json` |
| Entry: code | **V3 `createCodes("ENTRY", "SAMPLE", 1)`** → `ENTRY1` | `as-eln-lims-api` `getNextSequenceForType` → `ENTRY1` | `create-entry.json` |
| Entry: fields | `typeId`, `code`, `spaceId`, `projectId`, `experimentId: null`, `properties: {}` | same | `create-entry.json`, `create-stored.json` |
| Experimental Step | type does not exist (no types-templates plugin); the "Other" dialog offers only `ENTRY`, `FOLDER`, `COLLECTION`, `SPIKE_B6_COLLECTION` | `EXP1`, same as Entry | `create-experimental-step.json` (7.1) |
| Collection: write call | V1 aggregation service `insertExperiment` (`DSS1`, `eln-lims-api`), type `COLLECTION` | same, type `DEFAULT_EXPERIMENT` | `create-collection.json` |
| Collection: code | `getNextExperimentCode` → `SPIKE_PROJ_A_EXP_1` | same | `create-collection.json` |
| Collection: properties | only `{ "$NAME": … }` | only `{ "NAME": … }` | `create-collection.json`, `create-stored.json` |
| Hidden internal properties on create (`$XMLCOMMENTS`, `$ANNOTATIONS_STATE`) | none sent, none stored | none | `create-stored.json` |
| After create | empty `updateSamples`, `trashStorageSamples([])`, `setWebAppSettings` | same | `create-entry.json` |
| Edit one property, save: request | `executeOperations` / `UpdateSamplesOperation` with **all** properties (dynamic one included), space, project and collection re-sent as modified, parents/children as empty add/remove, no tags, no `metaData`, no annotations; then an empty `updateSamples` | same; plus array and multi-value properties (JSON text or arrays), single SAMPLE as one-element array (20.10: plain string) | `save-requests.json` |
| Property codes in the save | the stored codes (`SPIKE_…`; internal ELN codes would be `$NAME` because that is their code on 20.10) | stored codes without `$` | `save-requests.json`, `create-collection.json` |
| Values changed silently by the save (TIMESTAMP, REAL, HTML/XML, vocabulary, MULTILINE whitespace, DATE …) | none: only the edited `SPIKE_VARCHAR` differs before/after; parents and children unchanged | none | `edit-before-after.json` |
| TIMESTAMP on the view page (server `2026-12-23 11:34:56 +0000`) | `2026-12-23 11:34:56 +0000` (raw UTC string) | `2026-12-23 12:34:56 +0100` (converted to the browser zone) | `edit-before-after.json` (`timestampDisplay`) |
| TIMESTAMP in the edit form | **`2026-12-23 11:34:56 +0100`**: the UTC wall time with the browser's offset, i.e. one hour wrong | `2026-12-23 12:34:56 +0100` (correct) | same |
| TIMESTAMP written back after an unrelated edit | the original string `2026-12-23 11:34:56 +0000` (unchanged) | same | `save-requests.json` |
| TIMESTAMP after the user confirms the shown value | **sends `2026-12-23 11:34:56 +0100` → stored `10:34:56 +0000`: shifted by the zone offset** (2 h in summer) | sends `12:34:56 +0100` → same instant | `edit-before-after-touch-timestamp.json`, `save-requests-touch-timestamp.json` |

Notes:

- The timestamp "touch" retypes the value the form shows and presses Enter, as a user confirming the date picker would. It is a script action, not a person using the picker.
- On 20.10 the ELN's object codes come from V3 `createCodes`, on 7.1 from the ELN service. Both produce `<prefix><n>`; NextLaBIS can use `getNextSequenceForType` on both (it returns the same number on 20.10, `compat/eln-getNextSequenceForType.json`).
- Inferred, not run: other zones and summer time (the offset logic is the same, so the shift would be the zone offset of the date).

Consequence for the timestamp field: the server value is the truth (UTC). An ELN user on 20.10 who opens and confirms a timestamp shifts it by the zone offset, so a value written by the 20.10 ELN after such an edit is not reliable. NextLaBIS should convert to the display zone itself, write unchanged values back untouched (or not at all, with a partial update) and send an explicit offset when the user changes the value.
