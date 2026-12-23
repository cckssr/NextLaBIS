# Search, paging, cost

AP7 of the API spike, against openBIS 7.1.0. Scripts: `npm run search-criteria` (`src/searchCriteria.ts`, captures `captures/search/NN-<step>.json`, summary `_summary.json`) and `npm run bulk-cost` (`src/bulkCost.ts`, result `captures/search/_bulk-cost.json`). All times are measured from the Mac through the IAP tunnel, so they include about 40–50 ms of network round trip (a `count=0` search takes 45 ms).

## Search criteria for tables (#69)

All criteria are nested DTOs in `SampleSearchCriteria.criteria` with `operator` `AND`/`OR`. Field criteria carry `fieldName`, `fieldType` (`ATTRIBUTE` / `PROPERTY` / `ANY_PROPERTY`) and `fieldValue`.

| Need | Criteria DTO (JSON `@type` below `as.dto.`) | Result | Capture |
| --- | --- | --- | --- |
| by type | `sample.search.SampleTypeSearchCriteria` with a `CodeSearchCriteria` | ok | `01-by-type` |
| string property contains | `common.search.StringPropertySearchCriteria` + `StringContainsValue`; also `StrictlyStringPropertySearchCriteria` | ok, **case-insensitive** (`PLAIN` finds "plain text") | `02`–`04` |
| number range | `common.search.NumberPropertySearchCriteria` + `NumberGreaterThanOrEqualToValue` / `NumberLessThanValue` (two criteria, AND) | ok for INTEGER and REAL; on a VARCHAR property: "Criterion of type NumberPropertySearchCriteria cannot be applied to the data type VARCHAR" (the message lists every property type of the instance) | `05`–`07` |
| date range | `common.search.DatePropertySearchCriteria` + `DateLaterThanOrEqualToValue` / `DateEarlierThanOrEqualToValue` with string values (`"2026-12-01"`, `"2026-12-23 11:00:00"`) | ok for DATE and TIMESTAMP | `08`, `09` |
| vocabulary term | `common.search.ControlledVocabularyPropertySearchCriteria` with the term code as `fieldValue`; `StringPropertySearchCriteria` + `StringEqualToValue` also works, also on multi-value properties | ok | `10`–`12` |
| boolean | `common.search.BooleanPropertySearchCriteria`, `fieldValue: true` | ok | `13` |
| object property | `common.search.SamplePropertySearchCriteria` with `delegate` = a `SampleSearchCriteria` (e.g. `PermIdSearchCriteria`); a plain id as `fieldValue` fails ("Failed to read method parameter") | ok | `14` |
| any property | `common.search.AnyPropertySearchCriteria` (`fieldType: ANY_PROPERTY`) | ok | `15` |
| registration / modification date | `common.search.RegistrationDateSearchCriteria` / `ModificationDateSearchCriteria` with `DateObjectLaterThanOrEqualToValue` (epoch ms) or `DateLaterThanOrEqualToValue` (string) | ok | `16`–`18` |
| space / project / collection | `space.search.SpaceSearchCriteria`, `project.search.ProjectSearchCriteria`, `experiment.search.ExperimentSearchCriteria` (with `IdentifierSearchCriteria` or `CodeSearchCriteria`) | ok | `19`–`21` |
| without collection | `experiment.search.NoExperimentSearchCriteria` (package `experiment`, not `sample`) | ok | `22` |
| parents / children | `sample.search.SampleParentsSearchCriteria` / `SampleChildrenSearchCriteria` with sub-criteria | ok | `23`, `24` |
| OR, NOT | `operator: "OR"`; negation = a nested `SampleSearchCriteria` with `negated: true` | ok | `25`, `26` |

## Sorting and paging

- Sort with `fetchOptions.sort = SampleSortOptions { sortings: [Sorting { field, order: SortOrder { asc }, parameters }] }`.
- Fields: `CODE`, `PERM_ID`, `REGISTRATION_DATE`, `MODIFICATION_DATE`, `TYPE`, and `PROPERTY<code>` (e.g. `PROPERTYSPIKE_VARCHAR`). Sorting by property exists in 7.1 (`sortBy().property(code)` in the facade).
- **Sorting by an INTEGER property fails for the whole result** if one value is above 2^31: "PSQLException: ERROR: value "9007199254740992" is out of range for type integer" (`32-sort-property-integer-desc`). The value was written by the codec check (AP4). The server accepts such values (up to 2^63) but cannot sort them. Sorting by REAL and VARCHAR properties works.
- An unknown sort field: "Unknown column for sorting criteria field name: NOPE".
- `from`/`count` work; `totalCount` is the full number of matches regardless of `from`/`count` (15 for every page); `from` beyond the end returns `objects: []` with the correct `totalCount`.
- `count: 0` returns only `totalCount` (122 characters of JSON): the cheap counter.
- Without `sort` the order is stable between calls in this test (registration order), but undefined by contract; always sort when paging.

## Global search (#275)

`searchGlobally` with `GlobalSearchCriteria { criteria: [GlobalSearchTextCriteria { fieldValue: StringContainsValue | StringContainsExactlyValue }] }` and `GlobalSearchObjectFetchOptions { sample, experiment, dataSet, match: MatchFetchOptions }` (`match` must be a fetch-options DTO, `true` fails).

| Query | Result | Capture |
| --- | --- | --- |
| code fragment `PARENT` | 4 objects: the two parents (match "Identifier: …\nCode: …") and two objects that reference a parent in a SAMPLE property (empty `match`) | `global-code-fragment` |
| property text `plain text` | `SPIKE_OBJ_ALL`, match "Property 'varchar': plain text" (property label, not code) | `global-property-text` |
| permId | the object, match "Perm ID: …" | `global-permid` |
| exact code | the object | `global-code-exact` |
| vocabulary label `Official` | objects with the term, match uses the term **label** ("Official 1") | `global-vocabulary-label` |

Each hit has `objectKind` (SAMPLE / EXPERIMENT / DATA_SET), `objectPermId`, `objectIdentifier`, `match` (text with the matched fields, newline-separated) and `score`. `score` was **0 for every hit** and the order is not by relevance; ranking needs a `GlobalSearchObjectSortOptions` sort (not tested). Times 80–130 ms.

## Cost with 1000 objects

1000 objects of type `SPIKE_ALL_TYPES` (7 properties each, every 10th object has one parent) in the collection `SPIKE_BULK`; median of 3 calls; deleted again afterwards. Creating took about 3.6 s per batch of 200 objects with `executeOperations` (`CreateSamplesOperation`); trashing the 1000 objects took 2.9 s, confirming 1.9 s.

| count | empty fetch options | properties | + type + registrator | + parents + children | + collection, space, project, modifier, tags |
| --- | --- | --- | --- | --- | --- |
| 1 | 54 ms / 2 KiB | 51 ms / 2 KiB | 58 ms / 4 KiB | 67 ms / 7 KiB | 71 ms / 8 KiB |
| 100 | 87 ms / 167 KiB | 85 ms / 192 KiB | 85 ms / 193 KiB | 94 ms / 228 KiB | 107 ms / 195 KiB |
| 1000 | 137 ms / 1.6 MiB | 235 ms / 1.9 MiB | 294 ms / 1.9 MiB | 330 ms / 2.2 MiB | 364 ms / 1.8 MiB |

Other cases: page 10 (`from=900`, 100 rows, properties) 84 ms; sorted by a property 80 ms; property filter + 100 rows 78 ms; no `count` at all = all 1000 rows, 184 ms / 1.9 MiB.

Observations:

- Size is dominated by the response format, not by the data: every object carries all its fields (mostly `null`) and a full echo of its fetch options. An object without any fetch options is still about 1.7 KiB of JSON; properties add only about 0.25 KiB here.
- Shared sub-objects (type, registrator, space, collection) are sent once and then referenced by `@id`, so adding them costs almost nothing in size; parents/children add real data.
- Server time grows with the number of rows and sub-fetches (1000 rows with everything: about 0.3 s plus transfer), not with the page position.

### Counters per row (B12 `numberOfObjects`)

- One `count: 0` search per collection: 45 ms each; 15 collections sequentially 631 ms, in parallel 475 ms.
- `searchExperiments` with `samples` fetched: one call, but it transfers every object of every collection (1.7 MiB for 15 collections with 1000 objects).
- `samples: SampleFetchOptions { count: 0 }` inside the collection fetch options returns an **empty list**, not a count. There is no server-side aggregation.

### Rules of thumb

1. Tables: page size 50–100, always with `sort`, fetch only `properties` plus what the visible columns need (`type`, `registrator`/`modifier` are almost free). Avoid `parents`/`children` in list views; load them on the detail page.
2. Use `totalCount` from the same call for the pager; never fetch all rows to count.
3. Per-row counters: affordable as parallel `count: 0` searches for one visible page (≈ 50 ms each, about 0.5 s for 15 rows on this setup); not affordable for all collections of an instance in one view. Fetching child objects to count them is not an option.
4. Do not offer sorting by INTEGER properties without handling the server error (values above 2^31).
5. String search is case-insensitive; number and date criteria need the right data type, so the UI must pick the criteria by property data type.

## Object kind modifications (#583–#585)

`searchObjectKindModifications` with `ObjectKindCriteria { objectKinds: [...] }` and `OperationKindCriteria { operationKinds: ["CREATE_OR_DELETE", "UPDATE"] }` returns one entry per (object kind, operation kind) with `lastModificationTimeStamp` (epoch ms): 16 entries for SAMPLE, EXPERIMENT, PROJECT, SPACE, DATA_SET, DELETION, PROPERTY_TYPE and VOCABULARY_TERM.

After an update of one object and one collection (both with `properties: {}`), exactly `SAMPLE/UPDATE` and `EXPERIMENT/UPDATE` changed (`objectKindModifications-before` / `-after-update`). It says *that* something of a kind changed and when, not *what*: usable as a cheap poll ("has anything changed since T?") to decide whether to reload a list, not to find the changed entity.
