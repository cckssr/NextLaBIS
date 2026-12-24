# Compatibility: openBIS 20.10 (stable) and 7.1

Can NextLaBIS serve the stable openBIS line 20.10 next to 7.1 with one model? Both instances ran side by side on the test VM: 7.1.0 (`~/openbis`, image `openbis/openbis-app@sha256:8a6dd07c…`) and 20.10.13.1 (`~/openbis-2010`, image `openbis/openbis-app:20.10.13` = `@sha256:065a85de…`, the newest 20.10 tag on Docker Hub; PostgreSQL 15). The same scripts ran against both (`OPENBIS_TARGET=20.10` writes to `captures-2010/`).

Versions: the `openbis-app` tags `6.5`–`6.9.1` are the early-access line that led to 7.0; they are not a stable release and were not tested. "openBIS 6" in the sense of the stable line means 20.10.

Sources:

- `inventory-2010-diff.md`: methods, DTO classes, fields and enum values of both JS facades (read from source, not run).
- `analysis/compare-2010-captures.md`: generated diff of the 481 captures both versions wrote under the same name (405 with the same outcome).
- `captures*/compat/_summary.json`: targeted probes (`npm run compat`), `captures*/b6/_summary.json`: datasets (`npm run dataset-ownership`).

Consequence column: **same model** = nothing to do; **adapter maps** = the Phase 2 adapter translates, the model and UI stay; **capability flag** = the UI hides or disables a feature per server; **not available** = the feature does not exist on that version.

## Version and capability detection

| Check | 20.10.13.1 | 7.1.0 | Evidence |
| --- | --- | --- | --- |
| `getMajorVersion` / `getMinorVersion` (no login) | `3` / `7` | `7` / `1` | `compat/prelogin-getMajorVersion.json`, `…MinorVersion.json` |
| `getServerPublicInformation` (no login) | no version key | no version key | `compat/prelogin-getServerPublicInformation.json` |
| `/openbis/webapp/eln-lims/version.txt` (no login) | `20.10.13.1` | `7.1.0` | `compat/_summary.json` |
| `getServerInformation` `openbis-version` / `api-version` | `20.10.13.1` / `3.7` | `7.1.0` / `7.1` | `compat/getServerInformation.json` |
| `enabled-technologies` | no `admin`, no `eln-lims-types-templates`; has `dropbox-monitor`, `dataset-uploader`, `search-store`, `openbis-ng-ui` | `admin`, `eln-lims`, `eln-lims-types-templates` | same |
| AFS store | none (`searchDataStores` returns `DSS1` only; `DataStoreKindSearchCriteria` unknown) | `AFS` + `DSS1` | `b6/searchDataStores.json`, `seed/data-stores-DSS.json` |

Recommendation: detect before login with `getMajorVersion` (3 → 20.10 line, ≥ 7 → 7.x). After login, derive capability flags from `getServerInformation` and data store search: `afs` (data store of kind AFS), `typeGroups`, `arrayAndJsonTypes`, `multiValue`, `assignmentPatternUnique`, `metaData`, `transactions` = major ≥ 7.

## Results

| Feature | 20.10.13.1 | 7.1.0 | Consequence | Evidence |
| --- | --- | --- | --- | --- |
| JSON-RPC endpoint, `@id`/`@type` handling, `getX` map keys, back-references | same | same | same model | all captures |
| Entity shapes (Sample, Experiment, DataSet, Project, Space, Person) | same core fields; no `metaData`, `immutableDataDate`, split `*History` fields; extra `materialProperties` | see left | same model, 7.x-only fields optional | `compare-2010-captures.md` (DTO fields) |
| Not fetched vs empty | not fetched = `null` (also `properties`) | not fetched = `null`, but `properties` and `metaData` are `{}` without fetch option | same model; adapter always fetches `properties` and never reads `{}` as "no properties" | `read/object-get-empty.json`, `b6/getDataSets-empty.json` |
| Dates | epoch ms | epoch ms | same model | read captures |
| Scalar property values | strings (`"42"`, `"3.14"`, `"true"`), sent as numbers or strings | same | same model, same codecs | `compat/_summary.json` (`raw-property-values`, `integer-as-number-and-string`) |
| `TIMESTAMP` | normalised to UTC (`+0100` → `… +0000`, no zone → read as UTC) | same | same codecs | `compat/_summary.json` (`timestamp-roundtrip`) |
| `DATE`, `XML`, `HYPERLINK`, `CONTROLLEDVOCABULARY`, `SAMPLE` (returned as permId) | same | same | same codecs | `raw-property-values` |
| `JSON`, `ARRAY_INTEGER`, `ARRAY_REAL`, `ARRAY_STRING`, `ARRAY_TIMESTAMP` | not available: "Could not deserialize object" (unknown enum) | available | capability flag; codecs unused on 20.10 | `seed/property-SPIKE_JSON.json`, `inventory-2010-diff.md` (DataType) |
| `MATERIAL` data type, materials API | available (legacy) | removed | not available on 7.x; adapter must tolerate `MATERIAL` properties in 20.10 data (show read-only) | `inventory-2010-diff.md` (only read from source, not seeded) |
| `multiValue` on property types | **silently ignored**: `createPropertyTypes` with `multiValue: true` succeeds, the type is single-valued, `PropertyType` has no `multiValue`; an array value fails ("Could not deserialize object"), `"first, second"` is stored as one string | available, array values | capability flag; adapter must not send `multiValue` to 20.10 and must refuse multi-value edits | `seed/property-SPIKE_VARCHAR_MULTI.json`, `compat/multivalue-*.json` |
| `pattern`/`patternType`/`unique` on assignments | **silently ignored**: accepted in `createSampleTypes`, not stored, not enforced (pattern and unique violations are saved) | stored and enforced | capability flag; on 20.10 the UI cannot rely on server validation | `compat/pattern-violation.json`, `compat/unique-violation.json`, `seed/object-type-SPIKE_ALL_TYPES.json` |
| Unknown fields in general | ignored without error | rejected only for unknown `@type`/enum values | adapter sends only fields of the target version (a write that "succeeds" can lose data on 20.10) | same |
| `metaData` on entities and types | not available | available | capability flag | `inventory-2010-diff.md` |
| Type groups | not available | available | capability flag | `inventory-2010-diff.md` |
| AFS files | not available; files only as DSS datasets | AFS (object or collection permId as owner) and DSS | adapter maps (files list/upload per version) | `b6/afs-collection-owner.json` (7.1) |
| Dataset ownership (B6) | collection only, object only, or both; `experiment` filled from the object's collection | same | same model: `objectIdentifier` optional | `b6/_summary.json` on both |
| Dataset upload through DSS (session workspace + `createUploadedDataSet`) | works | works | same adapter code | `b6/upload-PHYS_*.json`, `b6/create-PHYS_*.json` |
| `DataSetCreation` | no `afsData`, `metaData` | has both | adapter maps | `inventory-2010-diff.md` |
| Move object to a collection in another space | refused: "Sample space must be the same as experiment space"; works with `spaceId` + `projectId` + `experimentId` | `experimentId` alone moves space and project too | adapter always sends space, project and collection | `compat/move-*.json`, `move/2-move-to-A.json` |
| Update of a single property | other properties kept | same | same model | `compat/_summary.json` |
| `null` / `""` / `{}` | `null` and `""` delete the value, `properties: {}` changes nothing | same | same model | `compat/_summary.json` (`write-null-empty-unset`) |
| Conflicts | no optimistic locking, last write wins | same | same (detection via `modificationDate`, #485) | `write/*` (same outcomes) |
| Atomicity, deletion lifecycle, freeze | same outcomes | same | same model | `write/*` |
| Error format | JSON-RPC error with `code 0`, `data.exceptionTypeName`; message ends in ` (Context: [...])`; authorization errors without the "Authorization failure" detail | no `Context` suffix | adapter strips ` (Context: …)` before matching messages | `compat/error-update-missing.json`, `compare-2010-captures.md` |
| Missing id in `getX` | `{}` | `{}` | same | `compat/_summary.json` (`error-format`) |
| Session fields | identical (`personalAccessTokenSession…` included) | | same model | `compat/getSessionInformation.json` |
| Personal access tokens | enabled, same calls | same | same | `session/*` |
| `getRights` | same per role | same | same | `compat/getRights-admin.json`, `session/*` |
| Search criteria, paging, `count: 0`, global search | same outcomes | same | same | `search/*` |
| Sort by property | works | works (fails on an INTEGER over 2^31, AP7) | same; not comparable for the overflow case (20.10 had no such value) | `compat/sort-by-property.json`, `search/32-*` |
| Sort by unknown field | SQL error leaks (`column t0.nope does not exist`) | "Unknown column for sorting criteria field name" | adapter validates sort fields itself | `search/35-sort-unknown-field.json` |
| Internal ELN codes | `$` prefix: `$NAME`, `$DOCUMENT`, `$SHOW_IN_PROJECT_OVERVIEW`, vocabularies `$STORAGE_FORMAT` … | without `$`: `NAME`, `DOCUMENT` … | adapter maps: `getPropertyTypes` matches the exact code only; property search accepts both spellings on both versions | `compat/getPropertyTypes-internal-codes.json`, `compat/search-property-*.json`, `eln/settings-property-types.json` |
| ELN master data | 12 object types, 2 collection types (no `EXPERIMENTAL_STEP`, `DEFAULT_EXPERIMENT`, `PERSON` without the types-templates plugin) | 16 / 3 | capability: UI must not assume ELN templates exist | `eln/_settings-summary.json` |
| `custom_widget` | in `PropertyType.metaData` (`$DOCUMENT`, `NOTES`, `PRODUCT.DESCRIPTION`: Word Processor) | in `PropertyType.metaData` (19 types, also Spreadsheet) | same location | `eln/_settings-summary.json` |
| ELN settings object | `/ELN_SETTINGS/GENERAL_ELN_SETTINGS`, empty | same | same | `eln/settings-general-eln-settings.json` |
| ELN file service (rich text images) | same URL scheme | same | same | `eln/_settings-summary.json` |
| `getNextSequenceForType` (`as-eln-lims-api`) | returns `1` | returns `1` | same | `compat/eln-getNextSequenceForType.json` |
| ELN creates objects | V3 `executeOperations`, code from V3 `createCodes`, `properties: {}`, `experimentId: null` | same, code from `getNextSequenceForType` | same model | `eln/create-entry.json` |
| ELN creates collections | V1 aggregation service `insertExperiment`, only `$NAME`; V3 `createExperiments` gives the same entity | same (`NAME`; rich text is HTML-cleaned by the service) | same: V3 create on both | `eln/create-collection.json`, `collection/_summary.json` |
| ELN save | all properties, nothing changed silently | same | same | `eln/save-requests.json`, `eln/edit-before-after.json` |
| ELN shows `TIMESTAMP` | view: raw UTC string; edit form: UTC wall time with the browser offset (wrong by the offset); confirming the shown value stores a shifted instant | converted to the browser zone, round trip correct | NextLaBIS converts itself; values written by the 20.10 ELN after a timestamp edit may be shifted | `eln/edit-before-after*.json` |
| Transaction coordinator | not available (HTTP 404) | available, but commits need PostgreSQL `max_prepared_transactions > 0` (0 on the test VM) | not used | `transaction/_summary.json` |
| AS transactions (`beginTransaction` …) | not available | available | not needed (use `executeOperations`, both) | `inventory-2010-diff.md` |
| `executeCustomDSSService` | not available | available | not used | `inventory-2010-diff.md` |

Not run on 20.10 (only read from source or not compared): `eln-token-check`, the codec check against nextapp codecs (`codec-check`; values have the same form as on 7.1 for the shared types), bulk cost, AFS. The person web app settings were empty on 20.10 because nobody had opened the ELN there.

## What this means for OpenBISModel and the codecs

1. One model can serve both versions. The 20.10 API is, for what NextLaBIS uses, a subset of 7.1 with the same wire format, the same entity shapes and the same value strings. 7.x-only fields (`metaData`, `multiValue`, `pattern`, `unique`, type groups, AFS) become optional model fields behind capability flags.
2. Differences the adapter must hide: `$`-prefixed internal codes on 20.10 (map to the unprefixed 7.x codes in the model), moving objects across spaces (send space, project and collection), files (AFS on 7.x, DSS datasets on 20.10), ` (Context: …)` in error messages, `properties: {}` vs `null` when not fetched.
3. The dangerous difference is that 20.10 silently drops unknown fields. A write that sets `multiValue`, `pattern`, `unique` or `metaData` returns success and stores nothing. The adapter must build write payloads per version, and the UI must hide these features on 20.10.
4. Codecs: the scalar codecs work unchanged on both. The JSON and array codecs are unused on 20.10. A `MATERIAL` codec (read-only) is needed only if 20.10 instances with legacy material data are to be shown.
5. B6 holds on both versions: `objectIdentifier` and `collectionIdentifier` must both be optional on `OpenbisDataset`, with at least one set.
