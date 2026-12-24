# Day 1 findings

Instance: openBIS 7.1.0 (`getServerInformation`: `openbis-version` 7.1.0, `api-version` 7.1), ELN-LIMS 7.1.0,
image `openbis/openbis-app@sha256:8a6dd07c…` (details in `captures/setup/docker-image.json`).

## Version and image

- The running image is an earlier push of the `7.1` tag (created 2026-12-22). On Docker Hub, `:7.1` and `:7.1.0` now both point to `sha256:19ef1ba1…` (re-pushed 2026-12-23). No tag matches the running digest. `compose.yaml` on the VM now pins the running digest (backup `compose.yaml.bak-20261223`).

## AP1: API inventory (details in `inventory.md`)

- AS: 157 JSON-RPC methods (6.6.0: 161), DSS: 4 (unchanged), AFS: 22 (6.6.0: 16).
- Material is gone in 7.1.0: the 10 `*Material*` methods, the 38 `as/dto/material/*` DTOs, the `MATERIAL` data type and `PropertyTypeCreation.materialTypeId` are removed.
- Also removed: `FileFormatType` DTOs. Added: type groups (`*TypeGroups`, 36 DTOs), `createDataStores`, `Spreadsheet`, `AccessDate`/`ImmutableDataDate` search criteria, computed-field plugin evaluation, AFS `hash`, `preview`, `snapshot`, `status`, `truncate`, `plain`.
- `pattern`/`patternType` live on the property assignment, not on the property type. New assignment fields: `unique`, `computedField`, `showRawValueInForms`.
- The instance serves no `.d.ts`; the npm package `@openbis/openbis.esm` only exists as 6.6.0 (with `.d.ts`). There is no published 7.x package.
- DSS (`DSS1`) still exists next to AFS (`AFS`, download URL `https://local.openbis.ch/afs-server`).

## AP2: seed (report in `captures/seed/_report-run1.json`, `_report-run2.json`)

Run 1 created 48 entities; run 2 created none (all 49 found, the AFS directory included).

Created: 2 spaces, 2 projects, 2 collections (type `COLLECTION`), vocabulary with 2 official and 1 unofficial term, 22 property types (16 data types, multi-value VARCHAR/CONTROLLEDVOCABULARY/SAMPLE, pattern, unique, mandatory), object types `SPIKE_ALL_TYPES` and `SPIKE_SIMPLE`, dataset type `SPIKE_DATA`, 12 objects (parents, child, cross-space grandchild, container + component, without collection, without project, shared without space), one frozen object, one object in the trash (deletion not confirmed). The AFS directory `/spike-dir` on `SPIKE_OBJ_ALL` was created while probing AFS; the seed step only finds it, so there is no create capture for it.

After the server configuration changes below (run 3/3b), the seed also created the dynamic property plugin `SPIKE_DYNAMIC_PLUGIN`, property `SPIKE_DYNAMIC` (assigned to `SPIKE_ALL_TYPES` via `updateSampleTypes`; value on `SPIKE_OBJ_ALL`: "computed by SPIKE_OBJ_ALL"), persons `spike_user` (USER on `SPIKE_A`) and `spike_observer` (OBSERVER on `SPIKE_A`). Run 4 created nothing (`_report-run4.json`: 56 found, 2 dataset steps failing, see below). Run 5 added the tag `SPIKE_TAG` (on `SPIKE_OBJ_ALL` and `SPIKE_COLL_A`); run 6 again created nothing (57 found).

Before the configuration changes (day 1, captured):

- Dynamic property: `createPlugins` was refused for `admin` ("not allowed to change code plugins configuration", needs `code-plugins.allowed-editing-users`).
- Users: `createPersons` failed with "persons unknown by the authentication service". The instance uses `file-authentication-service`; a user must exist in the AS password file first.

Still open:

- Datasets via AS `createDataSets` (`afsData: true`, no `physicalData`): "Physical data cannot be null for a physical data set". With a `PhysicalDataCreation` the call hits the unique constraint `data_afs_data_expe_id_samp_id_uk`: the earlier AFS `create` on the object had already registered an internal AFS data row for (collection, object). That row is not returned by `searchDataSets` or `Sample.dataSets`. Datasets stay in AP9 (optional).
- AFS file write: skipped. AFS is not JSON-RPC: url-encoded parameters, plain-text/JSON responses, and file contents use the binary chunk protocol of `afs/server-data-store-facade.js`. `list` (GET) and `create` (POST) work with the AS session token and the object permId as `owner`; `delete` via POST answers "Invalid HTTP method".
- A shared object without space was accepted (`/SPIKE_OBJ_SHARED`).

Roles as seen by the users (`captures/read/as-spike_*`): both see only `SPIKE_A` in `searchSpaces`. `getRights` returns `["UPDATE"]` on `SPIKE_OBJ_ALL` for the USER and `[]` for the OBSERVER, and no entry at all for the `SpacePermId` that was also asked for. `updateSamples` as OBSERVER is refused with "Access denied … None of method roles '[PROJECT_USER, …]'".

## AP5 and AP6 (details in `analysis/`)

- No optimistic locking: concurrent writes to the same property silently overwrite (last write wins); `modificationDate` changes on every update, also `properties: {}`. Detection for #485 in `analysis/write-and-conflicts.md`.
- `executeOperations` and multi-update `updateSamples` are atomic (rolled back on the first error).
- Deletion: trash (`deleteSamples` → `DeletionTechId`) → `revertDeletions` / `confirmDeletions`; deleting an unknown identifier returns `null` without error; a project or space with an object (also one in the trash) cannot be deleted. USER may create but not delete.
- `freeze: true` alone blocks property updates and deletion, not parent/child changes or moves; `freeze: false` is ignored.
- All errors: HTTP 200, `code` 0, category only from the message text (`analysis/errors.md`).
- Sessions: 12 h inactivity timeout, default 5 sessions per user; PATs (max 30 days, longer requests silently cut) work for the API but not in the ELN cookie; API and ELN session tokens are interchangeable.
- Created by AP5 and left on the instance: frozen collection `SPIKE_FROZEN_COLL` with `SPIKE_DEL_IN_FROZEN_COLL`, frozen object `SPIKE_FROZEN_PROPS`. All other test objects, the space `SPIKE_DEL_SPACE` and all PATs were deleted again.

## AP7 to AP9 (details in `analysis/`)

- All table criteria exist in V3 (type, typed property criteria, dates, space/project/collection, parents/children, OR, negation); string search is case-insensitive. Sorting by property exists (`PROPERTY<code>`), but sorting by an INTEGER property fails if any value exceeds 2^31. `count: 0` gives a cheap `totalCount`; there is no per-collection count aggregation.
- 1000 objects with properties: about 0.24 s and 1.9 MiB per call; 100 rows about 85 ms and 190 KiB (through the tunnel). Most of the size is response overhead (null fields, echoed fetch options).
- `searchGlobally` matches codes, permIds, property values and vocabulary labels; `score` is 0 without a sort.
- The ELN creates objects with V3 (`executeOperations`, codes from `as-eln-lims-api` `getNextSequenceForType`, no collection, no properties for an untouched form) but collections and web app settings with V1 (aggregation service `insertExperiment`, `setWebAppSettings` with webAppId `ELN-LIMS`). `custom_widget` sits on property types. The CKEditor file service exists and needs `sessionID` for downloads.
- AFS files of an object can be written, listed, read and deleted with the instance's JS facade; they are not datasets in the AS API.
- Created by AP7–AP9 and left on the instance: two 70-byte PNGs in the ELN file service (no delete API). `SPIKE_BULK`, the ELN test entities and the AFS test file were deleted again. `SPIKE_PROPS_MATRIX` keeps `SPIKE_INTEGER = 9007199254740992` from AP4, which reproduces the sort error.

## B6 and openBIS 20.10 (details in `analysis/entities.md`, `analysis/compatibility-2010.md`)

- B6 confirmed on 7.1.0 and 20.10.13.1 (`npm run dataset-ownership`, `captures/b6/`, `captures-2010/b6/`): a dataset can belong to a collection only (`sample: null`), to an object only (`experiment: null` when the object has no collection) or to both. For an object in a collection the server fills `experiment` itself. Without owner: "Experiment id and sample id cannot be both null". An `experimentId` other than the object's collection is refused. Same for CONTAINER and LINK (AS `createDataSets`) and PHYSICAL (DSS session workspace upload + `createUploadedDataSet`). On 7.1 AFS also takes a collection permId as file owner. The Dataset table in `entities.md` is now filled from these captures (`npm run field-table` would overwrite it from `captures/read/`, which has no datasets).
- Stable line = 20.10 (newest image `openbis/openbis-app:20.10.13` = 20.10.13.1). The `6.x` tags are the early-access line before 7.0, not tested.
- One model can serve both versions: same wire format, entity shapes, value strings (scalars as strings, TIMESTAMP in UTC), errors (plus a ` (Context: …)` suffix on 20.10), sessions, rights, search, conflicts. 20.10 lacks JSON/ARRAY_* types, multi-value properties, assignment `pattern`/`unique`, `metaData`, type groups and AFS, and still has MATERIAL.
- 20.10 silently ignores unknown fields: `multiValue`, `pattern`, `unique` are accepted and dropped, pattern and unique violations are saved. The adapter must build write payloads per version.
- Adapter must map: `$NAME`-style internal codes on 20.10 vs `NAME` on 7.1; moving an object to a collection in another space needs `spaceId` + `projectId` + `experimentId` on 20.10; files via DSS datasets on 20.10; not-fetched `properties` are `null` on 20.10 and `{}` on 7.1.
- Version detection before login: `getMajorVersion`/`getMinorVersion` (20.10: 3/7, 7.1: 7/1).

## ELN on 20.10, collections, atomic check and save (details in `analysis/eln-conventions.md`, `analysis/write-and-conflicts.md`)

- ELN 20.10.13.1 run in the browser (`OPENBIS_TARGET=20.10 npm run eln-create`, `npm run eln-capture`): objects are created like on 7.1 (V3 `executeOperations`, `experimentId: null`, `properties: {}`, no `$XMLCOMMENTS`/`$ANNOTATIONS_STATE`), but the code comes from V3 `createCodes`; collections through the V1 aggregation service with only `$NAME`. No Experimental Step type on 20.10. Save sends all properties on both versions; nothing else changes silently.
- TIMESTAMP in the 20.10 ELN: the view page shows the raw UTC string, the edit form shows the UTC wall time with the browser offset (`11:34:56 +0100` for `11:34:56 +0000`); confirming that value stores a time shifted by the offset. An unrelated edit writes the original string back. 7.1 converts correctly.
- Collections (`npm run collection-compare`, both versions): the aggregation service creates the same entity as V3 `createExperiments`; the only difference is that it HTML-cleans Word Processor values (drops `script`/`meta`/`link`, closes tags, refuses base64 images). NextLaBIS can create collections with V3 only.
- Transactions (`npm run transaction-test`, 7.1): enabled, but every commit fails on the test VM because PostgreSQL has `max_prepared_transactions = 0` (two-phase commit); a write in an open transaction locks the row and other writers wait until it ends (timeout default 3600 s). No built-in compare-and-set in `executeOperations` on either version. Recommendation: accept the remaining window, keep the client-side check (#485).
- Created and deleted again: ELN Entry and collection on 20.10, `SPIKE_COLL_ELNSVC`/`SPIKE_COLL_V3` on both, `SPIKE_TX_OBJ` on both; `SPIKE_OBJ_ALL` restored on both.

## Server configuration changes

All inside the `openbis-app` container, volume `openbis-app-etc` (`/etc/openbis/as/`, which is what `jetty/etc` resolves to). The start script only patches database/URL lines with `sed`, so the changes survive a restart.

| File | Change | Backup | Revert |
| --- | --- | --- | --- |
| `/etc/openbis/as/service.properties` | appended `code-plugins.allowed-editing-users = system, admin` (with a comment) | `/etc/openbis/as/service.properties.bak-20261223-spike` | copy the backup back, `docker compose restart openbis-app` |
| `/etc/openbis/as/passwd` | added `spike_user`, `spike_observer` with `bin/passwd.sh add` (random passwords, only in `tools/openbis-spike/.env`) | `/etc/openbis/as/passwd.bak-20261223-spike` | copy the backup back (file auth reads it at login) |
| `~/openbis/compose.yaml` on the VM | `openbis-app` image pinned to `openbis/openbis-app@sha256:8a6dd07c…` | `~/openbis/compose.yaml.bak-20261223` | copy the backup back |
| VM: `~/openbis-2010/` | separate compose project `openbis-2010` (openBIS 20.10.13.1 pinned by digest, `postgres:15` pinned by digest, own network and volumes `openbis-2010_*`, ports `127.0.0.1:18080/18081`, `.env` with generated passwords, `chmod 600`). Stopped after the spike | — | `cd ~/openbis-2010 && docker compose down -v && rm -rf ~/openbis-2010` (removes the volumes); restart with `docker compose up -d` |
| 20.10 container `/etc/openbis/as/passwd` (volume `openbis-2010_app-etc`) | added `spike_user`, `spike_observer` (same passwords as on 7.1, only in `.env`) | `/etc/openbis/as/passwd.bak-20261224-spike` | removed together with the stack |
| 7.1 data | `npm run dataset-ownership` created space `SPIKE_B6` (project, 2 collections, 2 objects, types `SPIKE_B6_OBJECT`, `SPIKE_B6_COLLECTION`, `SPIKE_B6_DATA`), external DMS `SPIKE_B6_DMS`, 6 CONTAINER/LINK datasets `SPIKE_B6_*`, 2 PHYSICAL datasets in `DSS1` (one text file each) and the AFS directory `/spike-b6-dir` owned by `SPIKE_B6_COLL` | — | delete the datasets, objects, collections, project and space with `deleteDataSets`/`deleteSamples`/`deleteExperiments`/`deleteProjects`/`deleteSpaces` (permanent deletion via `confirmDeletions`), then `deleteExternalDataManagementSystems`; types with `delete*Types`; AFS directory via the AFS facade `delete` |

`openbis-app` was restarted once (`docker compose restart openbis-app`, API back after about 30 s).

## Surprises for OpenBISModel.ts

- Requests need `"@id"` on every typed DTO (Jackson object identity); without it the server answers "Failed to read method parameter at index n". Responses use the same identity: repeated objects are replaced by their `@id` number.
- `getX` returns a map keyed by the id's string form (`"COLLECTION (EXPERIMENT)"` for an `EntityTypePermId`, the identifier for a `SampleIdentifier`).
- Scalar property values come back as strings (`INTEGER` "42", `REAL` "3.14", `BOOLEAN` "true") although they were sent as JSON numbers/booleans. Array types come back as typed arrays, multi-value properties as arrays.
- `TIMESTAMP` and `ARRAY_TIMESTAMP` values are normalised to UTC (`"2026-12-23 11:34:56 +0000"` for an input of `+0100`).
- `SAMPLE` properties are returned as permIds even when set by identifier; `sampleProperties` holds the resolved objects.
- New on `Sample`: `parentsRelationships`/`childrenRelationships` (map permId → `Relationship` with `parentAnnotations`/`childAnnotations`), `immutableDataDate`, `metaData`, `frozenFor*` flags.
- Vocabulary terms carry `official`; the unofficial term is returned by `getVocabularies` with `official: false`.
- `searchDeletions` returns the trashed object with the reason given at deletion.
- `getServerInformation` contains secrets in `as-service-properties` (transaction coordinator and interactive session keys); the captures mask them.
