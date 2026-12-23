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

Failed or skipped (captured, they are findings):

- Dynamic property: `createPlugins` is refused for `admin` ("not allowed to change code plugins configuration", needs `code-plugins.allowed-editing-users` in AS `service.properties`). `SPIKE_DYNAMIC` was not created.
- Users: `createPersons` fails with "persons unknown by the authentication service". The instance uses `file-authentication-service`; a user must first exist in the AS password file on the server. Role assignments were therefore not created.
- Datasets via AS `createDataSets` (`afsData: true`, no `physicalData`): "Physical data cannot be null for a physical data set". With a `PhysicalDataCreation` the call hits the unique constraint `data_afs_data_expe_id_samp_id_uk`: the earlier AFS `create` on the object had already registered an internal AFS data row for (collection, object). That row is not returned by `searchDataSets` or `Sample.dataSets`.
- AFS file write: skipped. AFS is not JSON-RPC: url-encoded parameters, plain-text/JSON responses, and file contents use the binary chunk protocol of `afs/server-data-store-facade.js`. `list` (GET) and `create` (POST) work with the AS session token and the object permId as `owner`; `delete` via POST answers "Invalid HTTP method".
- A shared object without space was accepted (`/SPIKE_OBJ_SHARED`).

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
