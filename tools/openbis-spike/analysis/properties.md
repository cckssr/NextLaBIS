# Property values: read, write, codecs

AP4 of the API spike, against openBIS 7.1.0 (Docker, `openbis/openbis-app@sha256:8a6dd07c…`). Writes go to the object `/SPIKE_A/SPIKE_PROJ_A/SPIKE_PROPS_MATRIX` (type `SPIKE_ALL_TYPES`) with `updateSamples` and one property per call; every case is read back. Codecs under test: `nextapp/src/lib/properties/*Codecs.ts`, imported read-only.

Evidence: `captures/props/` (`npm run property-matrix`), summary `captures/props/_matrix.json`, codec run `captures/props/_codecs.json` (`npm run codec-check`), ELN save `captures/eln/save-requests.json` (`npm run eln-capture`).

## Per data type

"Read form" is what `getSamples` with `withProperties` returns. "Unset" covers `null`, `""` and `[]` unless noted: all three remove the property (it is then missing from the `properties` map, never `null`).

| Data type | Read form | Accepted write forms | Rejected (error text) | null / empty | Codec |
| --- | --- | --- | --- | --- | --- |
| INTEGER | string `"42"` | string, JSON number, values beyond 2^31 and 2^53 (as string) | `"abc"`, `"3.5"`, `" 8 "` (whitespace), beyond 2^63: "Integer value 'abc' has improper format." | unset | parses to `number`: loses precision beyond 2^53 (`9007199254740993` → `…992` written back) |
| REAL | string, normalised: `"1e3"` → `"1000.0"`, `4` → `"4.0"` | string, JSON number, exponent | `"abc"`, `"2,5"` (comma): "Double value '2,5' has improper format." | unset | ok (`"4.0"` → 4 → `"4"` → server `"4.0"`) |
| BOOLEAN | string `"true"`/`"false"` | `"false"`, `true`, also `"TRUE"`, `"yes"`, `1` (all stored as `"true"`) | nothing rejected | unset | stricter than the server: `"yes"` is a parse error; server values are always `"true"`/`"false"`, so reading is fine |
| VARCHAR | string, whitespace kept | string, JSON number (stored as text), 10 000 and 1 000 000 chars | none (no length limit found up to 1M) | unset | ok |
| MULTILINE_VARCHAR | string, `\r\n` kept | string, 1M chars | none | unset | ok |
| HYPERLINK | string | `http://`, `https://`, `ftp://` | without scheme (`example.org`, `www.example.org`): "Hyperlink 'example.org' should start with one of the following protocols: '[http://, https://, ftp://]'" | unset | rejects `ftp://` (server accepts); adds `https://` to `www.…` (fine) |
| DATE | `"YYYY-MM-DD"` | `yyyy-MM-dd`, also `M/d/yy` (server message) | with time, `24.12.2026`, epoch number, `2026-02-30`: "Date value '…' has improper format. It must be one of '[yyyy-MM-dd M/d/yy]'." | unset | ok |
| TIMESTAMP | `"YYYY-MM-DD HH:mm:ss +0000"`, always converted to UTC | `"… +0100"`, ISO with `T` and offset or `Z`, without offset (taken as UTC), without seconds, date only (00:00 UTC) | epoch number, free text: "Date value '…' has improper format. It must be one of '[yyyy-MM-dd'T'HH:mm:ssXXX …]'" | unset | ok; the stored offset is lost on the server, so the codec can never show the offset the user typed |
| CONTROLLEDVOCABULARY | term code | official and unofficial term codes, lower case (`official_1` → `OFFICIAL_1`) | unknown code: "Vocabulary value 'NOT_A_TERM' of property '…' is not valid. It must exist in 'SPIKE_VOCAB' controlled vocabulary [...]" | unset | ok |
| SAMPLE (OBJECT) | permId string | permId, identifier (stored as permId) | unknown identifier ("Unknown sample: /NOPE/NOPE/NOPE"), id DTO ("class java.util.HashMap cannot be cast to class java.lang.String"), `""` ("Unknown sample: ") | `null` unsets; `""` is rejected | ok |
| XML | string | well-formed XML; with a `schema` on the property type only valid documents | not well-formed: "Provided value: <root><a> isn't a well formed XML document. …"; schema violation: "Provided value doesn't validate against schema of property type 'spike_xml_schema'. cvc-complex-type.2.4.a: …" | unset | ok |
| JSON | string, as sent (no re-formatting) | JSON text (object or array) | native JSON object ("class java.util.HashMap cannot be cast …"), invalid JSON (PostgreSQL error "invalid input syntax for type json") | unset | ok |
| ARRAY_INTEGER | JSON array of numbers `[1,2,3]` | number array, string array (`["1","2"]` → `[1,2]`), order and duplicates kept | decimals, nested lists, comma string `"1,2"`, scalar `5` (Jackson errors) | `null`, `[]` unset | no codec |
| ARRAY_REAL | number array | number or string array | non-numeric element | unset | no codec |
| ARRAY_STRING | string array, order and duplicates kept | string array, numbers (stored as strings), elements with commas | scalar string (Jackson parse error) | unset | no codec |
| ARRAY_TIMESTAMP | string array, UTC like TIMESTAMP | `"… +0100"`, ISO `Z` | `["bad"]`: "Wrong date format: bad" | unset | no codec |
| multiValue VARCHAR | string array, order and duplicates kept | array, also a scalar (`"single"` → `["single"]`) | — | unset | no codec (by design, `getPropertyCodec` returns null) |
| multiValue CONTROLLEDVOCABULARY | array, order and duplicates kept | official and unofficial codes | unknown code (same message as single value) | unset | no codec |
| multiValue SAMPLE | permId array | permIds, identifiers; **duplicates are removed** | — | `null` unsets, **`[]` is ignored** (the old value stays) | no codec |
| multiValue ARRAY_INTEGER | list of lists `[[1,2],[3]]` | list of lists | flat list (Jackson error) | unset | no codec |

## Special cases

| Case | Result | Capture |
| --- | --- | --- |
| Pattern violation | "Insert/Update failed - Value: 'XX-7' is not matching defined pattern!"; empty value allowed | `write-SPIKE_PATTERN-*.json` |
| Unique violation | "Insert/Update of object failed because property contains value that is not unique! (value: unique-1)" | `write-SPIKE_UNIQUE-*.json` |
| Mandatory missing on create | "Value of mandatory property 'SPIKE_MANDATORY' not specified."; the same for `null` and `""` on update | `special-create-without-mandatory.json`, `write-SPIKE_MANDATORY-*.json` |
| Writing the dynamic property | accepted without error, read back as written, then recomputed by the server shortly after ("computed by SPIKE_PROPS_MATRIX") | `write-SPIKE_DYNAMIC-write.json` |
| Unofficial term | accepted like an official one | `write-SPIKE_CONTROLLEDVOCABULARY-unofficial.json` |
| `$` prefix of internal codes | gone in openBIS 7: 0 of 127 property types start with `$`; 79 are `managedInternally` (e.g. `BARCODE`, `NAME`) | `internal-codes-searchPropertyTypes.json` |
| `sampleProperties` fetch option | does not change `properties` (still permIds); adds `sampleProperties` with the resolved objects, **always as an array, also for a single-value SAMPLE property** | `read-SPIKE_OBJ_ALL-properties-and-sampleProperties.json` |

## Update semantics

- An update with one property changes only that property; all others stay (`semantics-1-before` … `semantics-3-after-one`).
- `properties: {}` and an update without `properties` change no value but still bump `modificationDate` (`semantics-4` … `semantics-7`).
- To unset a value, send `null` (or `""`/`[]`, except for multi-value SAMPLE, where `[]` is ignored).

## ELN save behaviour

Editing one field (`SPIKE_VARCHAR`) of `SPIKE_OBJ_ALL` in the ELN and saving sends (`captures/eln/save-requests.json`):

1. `executeOperations` with one `UpdateSamplesOperation` that contains **all** properties of the object, not only the changed one. This includes the dynamic property (its current computed value) and the multi-value VARCHAR that the ELN form hides ("multi-value properties are not supported by the ELN and are hidden"). `ARRAY_*` values go as JSON text (`"[1,2,3]"`), the single-value SAMPLE property as a one-element array. Space, project and collection are re-sent as modified `FieldUpdateValue`s; parents/children as empty add/remove actions.
2. A second `updateSamples` with `properties: {}` and all relation fields unmodified (a no-op that bumps `modificationDate` again).
3. `executeCustomASService` `as-eln-lims-api` / `trashStorageSamples` with an empty list, plus `setWebAppSettings` and several reloads.

After the save, every other property read back unchanged (`after-save-and-restore-getSamples.json`). Because the ELN sends everything, a parallel change of another property by someone else is overwritten (relevant for B16 / #485). The ELN reuses `@id` values inside one request (`@id: 0` twice), so the server does not need them to be unique, only present.

## Codecs to change

| Codec | Problem | Evidence |
| --- | --- | --- |
| `integerCodec` (`numericCodecs.ts`) | parses to JS `number`; values beyond 2^53 lose digits and are written back changed (server accepts up to 2^63) | `_codecs.json`, row `matrix:over-2^53-string` |
| `hyperlinkCodec` (`hyperlinkCodecs.ts`) | rejects `ftp://…`, which the server accepts and returns | `_codecs.json`, row `matrix:ftp` |
| `materialCodec` (`materialCodecs.ts`) and `MATERIAL` in `PropertyDataType` | data type does not exist in openBIS 7.1 | `inventory.md`, section Property data types |
| `ARRAY_*` (no codec) | needed: server returns typed JSON arrays; ARRAY_TIMESTAMP in UTC format like TIMESTAMP | `write-SPIKE_ARRAY_*.json` |
| multi-value (no codec) | needed for multi-value VARCHAR, CONTROLLEDVOCABULARY, SAMPLE, ARRAY_*; SAMPLE drops duplicates and ignores `[]` | `write-SPIKE_*_MULTI-*.json` |
| `timestampCodec` (`dateTimeCodecs.ts`) | works, but the documented goal "equal instants in different offsets stay distinguishable" cannot hold: the server stores UTC only | `write-SPIKE_TIMESTAMP-offset-+0100.json` |
| `booleanCodec` | ok for reading; note that the server would store `"yes"`/`1` as true, so validation must stay client-side | `write-SPIKE_BOOLEAN-invalid.json` |

Codecs that passed every server value and round trip unchanged: REAL, VARCHAR, MULTILINE_VARCHAR, DATE, CONTROLLEDVOCABULARY, OBJECT, XML, JSON.

## All cases

<!-- cases:start (generated by npm run property-report) -->

| Property | Case | Sent | Result | Read back / error |
| --- | --- | --- | --- | --- |
| SPIKE_MANDATORY | missing-on-create | `{}` | rejected | Value of mandatory property 'SPIKE_MANDATORY' not specified. |
| SPIKE_INTEGER | string | `"7"` | accepted | `"7"` |
| SPIKE_INTEGER | native | `7` | accepted | `"7"` |
| SPIKE_INTEGER | invalid | `"abc"` | rejected | Integer value 'abc' has improper format. |
| SPIKE_INTEGER | decimal | `"3.5"` | rejected | Integer value '3.5' has improper format. |
| SPIKE_INTEGER | whitespace | `" 8 "` | rejected | Integer value ' 8 ' has improper format. |
| SPIKE_INTEGER | over-2^31 | `2147483648` | accepted | `"2147483648"` |
| SPIKE_INTEGER | over-2^53-string | `"9007199254740993"` | accepted | `"9007199254740993"` |
| SPIKE_INTEGER | over-2^63-string | `"92233720368547758070"` | rejected | Integer value '92233720368547758070' has improper format. |
| SPIKE_INTEGER | null | `null` | accepted | `"<absent>"` |
| SPIKE_INTEGER | empty | `""` | accepted | `"<absent>"` |
| SPIKE_REAL | string | `"2.5"` | accepted | `"2.5"` |
| SPIKE_REAL | native | `2.5` | accepted | `"2.5"` |
| SPIKE_REAL | invalid | `"abc"` | rejected | Double value 'abc' has improper format. |
| SPIKE_REAL | comma-decimal | `"2,5"` | rejected | Double value '2,5' has improper format. |
| SPIKE_REAL | exponent | `"1e3"` | accepted | `"1000.0"` |
| SPIKE_REAL | integer | `4` | accepted | `"4.0"` |
| SPIKE_REAL | null | `null` | accepted | `"<absent>"` |
| SPIKE_REAL | empty | `""` | accepted | `"<absent>"` |
| SPIKE_BOOLEAN | string | `"false"` | accepted | `"false"` |
| SPIKE_BOOLEAN | native | `true` | accepted | `"true"` |
| SPIKE_BOOLEAN | invalid | `"yes"` | accepted | `"true"` |
| SPIKE_BOOLEAN | upper | `"TRUE"` | accepted | `"true"` |
| SPIKE_BOOLEAN | number | `1` | accepted | `"true"` |
| SPIKE_BOOLEAN | null | `null` | accepted | `"<absent>"` |
| SPIKE_BOOLEAN | empty | `""` | accepted | `"<absent>"` |
| SPIKE_VARCHAR | string | `"text"` | accepted | `"text"` |
| SPIKE_VARCHAR | native | `5` | accepted | `"5"` |
| SPIKE_VARCHAR | whitespace | `"  spaced  "` | accepted | `"  spaced  "` |
| SPIKE_VARCHAR | len-10k | `"xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx… (10000 chars)"` | accepted | `"xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx… (10000 chars)"` |
| SPIKE_VARCHAR | len-1M | `"yyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyy… (1000000 chars)"` | accepted | `"yyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyy… (1000000 chars)"` |
| SPIKE_VARCHAR | null | `null` | accepted | `"<absent>"` |
| SPIKE_VARCHAR | empty | `""` | accepted | `"<absent>"` |
| SPIKE_MULTILINE_VARCHAR | crlf | `"line 1\r\nline 2"` | accepted | `"line 1\r\nline 2"` |
| SPIKE_MULTILINE_VARCHAR | lf | `"a\nb"` | accepted | `"a\nb"` |
| SPIKE_MULTILINE_VARCHAR | len-1M | `"yyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyy… (1000000 chars)"` | accepted | `"yyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyy… (1000000 chars)"` |
| SPIKE_MULTILINE_VARCHAR | null | `null` | accepted | `"<absent>"` |
| SPIKE_MULTILINE_VARCHAR | empty | `""` | accepted | `"<absent>"` |
| SPIKE_HYPERLINK | https | `"https://example.org/x?y=1"` | accepted | `"https://example.org/x?y=1"` |
| SPIKE_HYPERLINK | no-scheme | `"example.org"` | rejected | Hyperlink 'example.org' should start with one of the following protocols: '[http://, https://, ftp://]' |
| SPIKE_HYPERLINK | ftp | `"ftp://example.org"` | accepted | `"ftp://example.org"` |
| SPIKE_HYPERLINK | invalid | `"not a url"` | rejected | Hyperlink 'not a url' should start with one of the following protocols: '[http://, https://, ftp://]' |
| SPIKE_HYPERLINK | null | `null` | accepted | `"<absent>"` |
| SPIKE_HYPERLINK | empty | `""` | accepted | `"<absent>"` |
| SPIKE_DATE | iso | `"2026-12-24"` | accepted | `"2026-12-24"` |
| SPIKE_DATE | with-time | `"2026-12-24 10:00:00"` | rejected | Date value '2026-12-24 10:00:00' has improper format. It must be one of '[yyyy-MM-dd M/d/yy]'. |
| SPIKE_DATE | german | `"24.12.2026"` | rejected | Date value '24.12.2026' has improper format. It must be one of '[yyyy-MM-dd M/d/yy]'. |
| SPIKE_DATE | epoch-native | `1798000000000` | rejected | Date value '1798000000000' has improper format. It must be one of '[yyyy-MM-dd M/d/yy]'. |
| SPIKE_DATE | invalid | `"2026-02-30"` | rejected | Date value '2026-02-30' has improper format. It must be one of '[yyyy-MM-dd M/d/yy]'. |
| SPIKE_DATE | null | `null` | accepted | `"<absent>"` |
| SPIKE_DATE | empty | `""` | accepted | `"<absent>"` |
| SPIKE_TIMESTAMP | no-offset | `"2026-12-24 10:00:00"` | accepted | `"2026-12-24 10:00:00 +0000"` |
| SPIKE_TIMESTAMP | offset-+0100 | `"2026-12-24 10:00:00 +0100"` | accepted | `"2026-12-24 09:00:00 +0000"` |
| SPIKE_TIMESTAMP | iso-T-offset | `"2026-12-24T10:00:00+01:00"` | accepted | `"2026-12-24 09:00:00 +0000"` |
| SPIKE_TIMESTAMP | iso-Z | `"2026-12-24T10:00:00Z"` | accepted | `"2026-12-24 10:00:00 +0000"` |
| SPIKE_TIMESTAMP | no-seconds | `"2026-12-24 10:00"` | accepted | `"2026-12-24 10:00:00 +0000"` |
| SPIKE_TIMESTAMP | date-only | `"2026-12-24"` | accepted | `"2026-12-24 00:00:00 +0000"` |
| SPIKE_TIMESTAMP | epoch-native | `1798000000000` | rejected | Date value '1798000000000' has improper format. It must be one of '[yyyy-MM-dd'T'HH:mm:ssXXX yyyy-MM-dd'T'HH:mm:ssX yyyy-MM-dd'T'HH:mm:ss yyyy-MM-dd'T'HH:mm yyy |
| SPIKE_TIMESTAMP | invalid | `"tomorrow"` | rejected | Date value 'tomorrow' has improper format. It must be one of '[yyyy-MM-dd'T'HH:mm:ssXXX yyyy-MM-dd'T'HH:mm:ssX yyyy-MM-dd'T'HH:mm:ss yyyy-MM-dd'T'HH:mm yyyy-MM- |
| SPIKE_TIMESTAMP | null | `null` | accepted | `"<absent>"` |
| SPIKE_TIMESTAMP | empty | `""` | accepted | `"<absent>"` |
| SPIKE_CONTROLLEDVOCABULARY | official | `"OFFICIAL_2"` | accepted | `"OFFICIAL_2"` |
| SPIKE_CONTROLLEDVOCABULARY | unofficial | `"UNOFFICIAL_1"` | accepted | `"UNOFFICIAL_1"` |
| SPIKE_CONTROLLEDVOCABULARY | lowercase | `"official_1"` | accepted | `"OFFICIAL_1"` |
| SPIKE_CONTROLLEDVOCABULARY | unknown | `"NOT_A_TERM"` | rejected | Vocabulary value 'NOT_A_TERM' of property 'SPIKE_CONTROLLEDVOCABULARY' is not valid. It must exist in 'SPIKE_VOCAB' controlled vocabulary [OFFICIAL_2, UNOFFICIA |
| SPIKE_CONTROLLEDVOCABULARY | null | `null` | accepted | `"<absent>"` |
| SPIKE_CONTROLLEDVOCABULARY | empty | `""` | accepted | `"<absent>"` |
| SPIKE_SAMPLE | permId | `"20261223214010545-109"` | accepted | `"20261223214010545-109"` |
| SPIKE_SAMPLE | identifier | `"/SPIKE_A/SPIKE_PROJ_A/SPIKE_PARENT_1"` | accepted | `"20261223214009443-108"` |
| SPIKE_SAMPLE | unknown-identifier | `"/NOPE/NOPE/NOPE"` | rejected | Unknown sample: /NOPE/NOPE/NOPE |
| SPIKE_SAMPLE | id-dto | `{"@type":"as.dto.sample.id.SamplePermId","permId":"2026122321401054…` | rejected | class java.util.HashMap cannot be cast to class java.lang.String (java.util.HashMap and java.lang.String are in module java.base of loader 'bootstrap') |
| SPIKE_SAMPLE | null | `null` | accepted | `"<absent>"` |
| SPIKE_SAMPLE | empty | `""` | rejected | Unknown sample:  |
| SPIKE_XML | valid | `"<root><a>1</a></root>"` | accepted | `"<root><a>1</a></root>"` |
| SPIKE_XML | not-well-formed | `"<root><a>"` | rejected | Provided value: <root><a> isn't a well formed XML document. XML document structures must start and end within the same entity. |
| SPIKE_XML | null | `null` | accepted | `"<absent>"` |
| SPIKE_XML | empty | `""` | accepted | `"<absent>"` |
| SPIKE_XML_SCHEMA | schema-valid | `"<root><a>1</a></root>"` | accepted | `"<root><a>1</a></root>"` |
| SPIKE_XML_SCHEMA | schema-invalid | `"<root><b>x</b></root>"` | rejected | Provided value doesn't validate against schema of property type 'spike_xml_schema'. cvc-complex-type.2.4.a: Invalid content was found starting with element 'b'. |
| SPIKE_JSON | string-object | `"{\"a\": 1}"` | accepted | `"{\"a\": 1}"` |
| SPIKE_JSON | native-object | `{"a":1}` | rejected | class java.util.HashMap cannot be cast to class java.lang.String (java.util.HashMap and java.lang.String are in module java.base of loader 'bootstrap') |
| SPIKE_JSON | string-array | `"[1, 2]"` | accepted | `"[1, 2]"` |
| SPIKE_JSON | invalid | `"{bad"` | rejected | ERROR: invalid input syntax for type json Detail: Token "bad" is invalid. Where: JSON data, line 1: {bad unnamed portal parameter $6 = '...' |
| SPIKE_JSON | null | `null` | accepted | `"<absent>"` |
| SPIKE_JSON | empty | `""` | accepted | `"<absent>"` |
| SPIKE_ARRAY_INTEGER | native | `[3,1,2]` | accepted | `[3,1,2]` |
| SPIKE_ARRAY_INTEGER | strings | `["1","2"]` | accepted | `[1,2]` |
| SPIKE_ARRAY_INTEGER | duplicates | `[1,1]` | accepted | `[1,1]` |
| SPIKE_ARRAY_INTEGER | decimal | `[1.5]` | rejected | Array value '[Ljava.lang.String;@6e55a0ac' is not valid. At least one element is not a valid integer value. |
| SPIKE_ARRAY_INTEGER | comma-string | `"1,2"` | rejected | com.fasterxml.jackson.core.JsonParseException: Unexpected character (',' (code 44)): Expected space separating root-level values at [Source: REDACTED (`StreamRe |
| SPIKE_ARRAY_INTEGER | scalar-native | `5` | rejected | com.fasterxml.jackson.databind.exc.MismatchedInputException: Cannot deserialize value of type `java.lang.String[]` from Integer value (token `JsonToken.VALUE_NU |
| SPIKE_ARRAY_INTEGER | nested | `[[1,2]]` | rejected | Array value '[Ljava.lang.String;@47251019' is not valid. At least one element is not a valid integer value. |
| SPIKE_ARRAY_INTEGER | empty-list | `[]` | accepted | `"<absent>"` |
| SPIKE_ARRAY_INTEGER | null | `null` | accepted | `"<absent>"` |
| SPIKE_ARRAY_REAL | native | `[1.5,0.25]` | accepted | `[1.5,0.25]` |
| SPIKE_ARRAY_REAL | strings | `["2.5"]` | accepted | `[2.5]` |
| SPIKE_ARRAY_REAL | invalid | `["x"]` | rejected | Array value '[Ljava.lang.String;@37d97fb2' is not valid. At least one element is not a valid real value. |
| SPIKE_ARRAY_REAL | empty-list | `[]` | accepted | `"<absent>"` |
| SPIKE_ARRAY_REAL | null | `null` | accepted | `"<absent>"` |
| SPIKE_ARRAY_STRING | native | `["b","a","a"]` | accepted | `["b","a","a"]` |
| SPIKE_ARRAY_STRING | numbers | `[1,2]` | accepted | `["1","2"]` |
| SPIKE_ARRAY_STRING | with-comma | `["a,b","c"]` | accepted | `["a,b","c"]` |
| SPIKE_ARRAY_STRING | scalar-string | `"a"` | rejected | com.fasterxml.jackson.core.JsonParseException: Unrecognized token 'a': was expecting (JSON String, Number, Array, Object or token 'null', 'true' or 'false') at  |
| SPIKE_ARRAY_STRING | empty-list | `[]` | accepted | `"<absent>"` |
| SPIKE_ARRAY_STRING | null | `null` | accepted | `"<absent>"` |
| SPIKE_ARRAY_TIMESTAMP | offset-+0100 | `["2026-12-24 10:00:00 +0100"]` | accepted | `["2026-12-24 09:00:00 +0000"]` |
| SPIKE_ARRAY_TIMESTAMP | iso-Z | `["2026-12-24T10:00:00Z"]` | accepted | `["2026-12-24 10:00:00 +0000"]` |
| SPIKE_ARRAY_TIMESTAMP | invalid | `["bad"]` | rejected | Wrong date format: bad |
| SPIKE_ARRAY_TIMESTAMP | empty-list | `[]` | accepted | `"<absent>"` |
| SPIKE_ARRAY_TIMESTAMP | null | `null` | accepted | `"<absent>"` |
| SPIKE_VARCHAR_MULTI | order | `["b","a"]` | accepted | `["b","a"]` |
| SPIKE_VARCHAR_MULTI | duplicates | `["a","a"]` | accepted | `["a","a"]` |
| SPIKE_VARCHAR_MULTI | scalar-string | `"single"` | accepted | `["single"]` |
| SPIKE_VARCHAR_MULTI | empty-list | `[]` | accepted | `"<absent>"` |
| SPIKE_VARCHAR_MULTI | null | `null` | accepted | `"<absent>"` |
| SPIKE_CONTROLLEDVOCABULARY_MULTI | order | `["OFFICIAL_2","OFFICIAL_1"]` | accepted | `["OFFICIAL_2","OFFICIAL_1"]` |
| SPIKE_CONTROLLEDVOCABULARY_MULTI | duplicates | `["OFFICIAL_1","OFFICIAL_1"]` | accepted | `["OFFICIAL_1","OFFICIAL_1"]` |
| SPIKE_CONTROLLEDVOCABULARY_MULTI | unofficial | `["UNOFFICIAL_1"]` | accepted | `["UNOFFICIAL_1"]` |
| SPIKE_CONTROLLEDVOCABULARY_MULTI | unknown | `["NOT_A_TERM"]` | rejected | Vocabulary value 'NOT_A_TERM' of property 'SPIKE_CONTROLLEDVOCABULARY_MULTI' is not valid. It must exist in 'SPIKE_VOCAB' controlled vocabulary [OFFICIAL_2, UNO |
| SPIKE_CONTROLLEDVOCABULARY_MULTI | empty-list | `[]` | accepted | `"<absent>"` |
| SPIKE_CONTROLLEDVOCABULARY_MULTI | null | `null` | accepted | `"<absent>"` |
| SPIKE_SAMPLE_MULTI | order | `["20261223214010545-109","20261223214009443-108"]` | accepted | `["20261223214010545-109","20261223214009443-108"]` |
| SPIKE_SAMPLE_MULTI | duplicates | `["20261223214009443-108","20261223214009443-108"]` | accepted | `["20261223214009443-108"]` |
| SPIKE_SAMPLE_MULTI | identifiers | `["/SPIKE_A/SPIKE_PROJ_A/SPIKE_PARENT_2"]` | accepted | `["20261223214010545-109"]` |
| SPIKE_SAMPLE_MULTI | empty-list | `[]` | accepted | `["20261223214010545-109"]` |
| SPIKE_SAMPLE_MULTI | null | `null` | accepted | `"<absent>"` |
| SPIKE_ARRAY_INTEGER_MULTI | list-of-lists | `[[1,2],[3]]` | accepted | `[[1,2],[3]]` |
| SPIKE_ARRAY_INTEGER_MULTI | flat-list | `[1,2]` | rejected | com.fasterxml.jackson.databind.exc.MismatchedInputException: Cannot deserialize value of type `java.lang.String[]` from Integer value (token `JsonToken.VALUE_NU |
| SPIKE_ARRAY_INTEGER_MULTI | empty-list | `[]` | accepted | `"<absent>"` |
| SPIKE_ARRAY_INTEGER_MULTI | null | `null` | accepted | `"<absent>"` |
| SPIKE_PATTERN | match | `"SP-7"` | accepted | `"SP-7"` |
| SPIKE_PATTERN | violation | `"XX-7"` | rejected | Insert/Update failed - Value: 'XX-7' is not matching defined pattern!  |
| SPIKE_PATTERN | empty | `""` | accepted | `"<absent>"` |
| SPIKE_UNIQUE | same-as-SPIKE_OBJ_ALL | `"unique-1"` | rejected | Insert/Update of object failed because property contains value that is not unique! (value: unique-1) |
| SPIKE_UNIQUE | different | `"unique-matrix"` | accepted | `"unique-matrix"` |
| SPIKE_DYNAMIC | write | `"manual value"` | accepted | `"manual value"` |
| SPIKE_MANDATORY | null | `null` | rejected | Value of mandatory property 'SPIKE_MANDATORY' not specified. |
| SPIKE_MANDATORY | empty | `""` | rejected | Value of mandatory property 'SPIKE_MANDATORY' not specified. |
| SPIKE_MANDATORY | restore | `"required value"` | accepted | `"required value"` |
| (semantics) | update-one-property | `{"SPIKE_INTEGER":2}` | accepted | `{"SPIKE_VARCHAR":"keep me","SPIKE_INTEGER":"2","propertyCount":"6 →…` |
| (semantics) | empty-properties-map | `{}` | accepted | `{"sameValues":true,"modificationDateChanged":true}` |
| (semantics) | no-properties-field | `"(field omitted)"` | accepted | `{"sameValues":true,"modificationDateChanged":true}` |
| (internal codes) | managedInternally | `null` | accepted | `{"total":127,"managedInternally":79,"withDollar":[],"internalSample…` |

<!-- cases:end -->
