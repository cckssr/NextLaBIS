/**
 * AP4: property values.
 *
 * 1. Raw read of every property of SPIKE_OBJ_ALL, with and without the sampleProperties fetch option.
 * 2. Write matrix on a separate object SPIKE_PROPS_MATRIX (type SPIKE_ALL_TYPES): one updateSamples
 *    per case, captured (ok or error), then read back.
 * 3. Special cases (pattern, unique, mandatory, dynamic, schema, internal codes) and update semantics.
 *
 * Captures: captures/props/. Summary: captures/props/_matrix.json (input for analysis/properties.md).
 *
 *   npm run property-matrix
 */
import { CaptureTarget, OpenBisRpcError, RpcClient, errorText, loadEnv } from "./rpc.js";

const c = new RpcClient(loadEnv());
const t = (type: string, fields: Record<string, unknown> = {}) => ({ "@type": `as.dto.${type}`, ...fields });
const cap = (name: string): CaptureTarget => ({ pkg: "props", name });

const PROJ_A = "/SPIKE_A/SPIKE_PROJ_A";
const MATRIX = `${PROJ_A}/SPIKE_PROPS_MATRIX`;
const objectId = (identifier: string) => t("sample.id.SampleIdentifier", { identifier });
const propertyTypeId = (permId: string) => t("property.id.PropertyTypePermId", { permId });
const typeId = (code: string) => t("entitytype.id.EntityTypePermId", { permId: code, entityKind: "SAMPLE" });

type Sample = { permId: { permId: string }; properties: Record<string, unknown>; modificationDate: number; sampleProperties?: unknown };
const PROPS_FO = t("sample.fetchoptions.SampleFetchOptions", { properties: t("property.fetchoptions.PropertyFetchOptions") });

async function readSample(identifier: string, fo: unknown = PROPS_FO, capture?: CaptureTarget): Promise<Sample | undefined> {
  const m = await c.call<Record<string, Sample>>("getSamples", [[objectId(identifier)], fo], capture);
  return Object.values(m ?? {})[0];
}

const errText = (e: unknown) => (e instanceof OpenBisRpcError ? e.rpcError.message : errorText(e));

// Extra property types for the matrix ------------------------------------------------------------

const XSD = `<?xml version="1.0" encoding="UTF-8"?>
<xs:schema xmlns:xs="http://www.w3.org/2001/XMLSchema">
  <xs:element name="root">
    <xs:complexType><xs:sequence><xs:element name="a" type="xs:integer"/></xs:sequence></xs:complexType>
  </xs:element>
</xs:schema>`;

const EXTRA_PROPERTIES = [
  { code: "SPIKE_ARRAY_INTEGER_MULTI", dataType: "ARRAY_INTEGER", multiValue: true, schema: null },
  { code: "SPIKE_XML_SCHEMA", dataType: "XML", multiValue: false, schema: XSD },
];

async function ensureExtraProperties(): Promise<string[]> {
  const notes: string[] = [];
  for (const p of EXTRA_PROPERTIES) {
    const existing = await c.call<Record<string, unknown>>("getPropertyTypes", [[propertyTypeId(p.code)], t("property.fetchoptions.PropertyTypeFetchOptions")]);
    if (Object.keys(existing).length === 0) {
      try {
        await c.call(
          "createPropertyTypes",
          [[t("property.create.PropertyTypeCreation", { code: p.code, label: p.code.toLowerCase(), description: "API spike AP4", dataType: p.dataType, multiValue: p.multiValue, schema: p.schema })]],
          cap(`setup-create-${p.code}`),
        );
      } catch (e) {
        notes.push(`${p.code}: ${errText(e)}`);
        continue;
      }
    }
    const type = await c.call<Record<string, { propertyAssignments: { propertyType: { code: string } }[] }>>("getSampleTypes", [
      [typeId("SPIKE_ALL_TYPES")],
      t("sample.fetchoptions.SampleTypeFetchOptions", {
        propertyAssignments: t("property.fetchoptions.PropertyAssignmentFetchOptions", { propertyType: t("property.fetchoptions.PropertyTypeFetchOptions") }),
      }),
    ]);
    const assigned = Object.values(type)[0].propertyAssignments.some((a) => typeof a === "object" && a.propertyType?.code === p.code);
    if (!assigned) {
      try {
        await c.call(
          "updateSampleTypes",
          [
            [
              t("sample.update.SampleTypeUpdate", {
                typeId: typeId("SPIKE_ALL_TYPES"),
                propertyAssignments: t("entitytype.update.PropertyAssignmentListUpdateValue", {
                  actions: [t("common.update.ListUpdateActionAdd", { items: [t("property.create.PropertyAssignmentCreation", { propertyTypeId: propertyTypeId(p.code), section: "AP4" })] })],
                }),
              }),
            ],
          ],
          cap(`setup-assign-${p.code}`),
        );
      } catch (e) {
        notes.push(`assign ${p.code}: ${errText(e)}`);
      }
    }
  }
  return notes;
}

// Cases ------------------------------------------------------------------------------------------

interface Case {
  property: string;
  name: string;
  value: unknown;
}

const LONG_10K = "x".repeat(10_000);
const LONG_1M = "y".repeat(1_000_000);

function buildCases(parent1: string, parent2: string): Case[] {
  const cases: Case[] = [];
  const add = (property: string, entries: Record<string, unknown>) => {
    for (const [name, value] of Object.entries(entries)) cases.push({ property, name, value });
  };
  add("SPIKE_INTEGER", {
    string: "7",
    native: 7,
    invalid: "abc",
    decimal: "3.5",
    whitespace: " 8 ",
    "over-2^31": 2147483648,
    "over-2^53-string": "9007199254740993",
    "over-2^63-string": "92233720368547758070",
    null: null,
    empty: "",
  });
  add("SPIKE_REAL", { string: "2.5", native: 2.5, invalid: "abc", "comma-decimal": "2,5", exponent: "1e3", integer: 4, null: null, empty: "" });
  add("SPIKE_BOOLEAN", { string: "false", native: true, invalid: "yes", upper: "TRUE", number: 1, null: null, empty: "" });
  add("SPIKE_VARCHAR", { string: "text", native: 5, whitespace: "  spaced  ", "len-10k": LONG_10K, "len-1M": LONG_1M, null: null, empty: "" });
  add("SPIKE_MULTILINE_VARCHAR", { crlf: "line 1\r\nline 2", lf: "a\nb", "len-1M": LONG_1M, null: null, empty: "" });
  add("SPIKE_HYPERLINK", { https: "https://example.org/x?y=1", "no-scheme": "example.org", ftp: "ftp://example.org", invalid: "not a url", null: null, empty: "" });
  add("SPIKE_DATE", {
    iso: "2026-12-24",
    "with-time": "2026-12-24 10:00:00",
    german: "24.12.2026",
    "epoch-native": 1798000000000,
    invalid: "2026-02-30",
    null: null,
    empty: "",
  });
  add("SPIKE_TIMESTAMP", {
    "no-offset": "2026-12-24 10:00:00",
    "offset-+0100": "2026-12-24 10:00:00 +0100",
    "iso-T-offset": "2026-12-24T10:00:00+01:00",
    "iso-Z": "2026-12-24T10:00:00Z",
    "no-seconds": "2026-12-24 10:00",
    "date-only": "2026-12-24",
    "epoch-native": 1798000000000,
    invalid: "tomorrow",
    null: null,
    empty: "",
  });
  add("SPIKE_CONTROLLEDVOCABULARY", { official: "OFFICIAL_2", unofficial: "UNOFFICIAL_1", lowercase: "official_1", unknown: "NOT_A_TERM", null: null, empty: "" });
  add("SPIKE_SAMPLE", {
    permId: parent2,
    identifier: `${PROJ_A}/SPIKE_PARENT_1`,
    "unknown-identifier": "/NOPE/NOPE/NOPE",
    "id-dto": t("sample.id.SamplePermId", { permId: parent2 }),
    null: null,
    empty: "",
  });
  add("SPIKE_XML", { valid: "<root><a>1</a></root>", "not-well-formed": "<root><a>", null: null, empty: "" });
  add("SPIKE_XML_SCHEMA", { "schema-valid": "<root><a>1</a></root>", "schema-invalid": "<root><b>x</b></root>" });
  add("SPIKE_JSON", { "string-object": '{"a": 1}', "native-object": { a: 1 }, "string-array": "[1, 2]", invalid: "{bad", null: null, empty: "" });
  add("SPIKE_ARRAY_INTEGER", {
    native: [3, 1, 2],
    strings: ["1", "2"],
    duplicates: [1, 1],
    decimal: [1.5],
    "comma-string": "1,2",
    "scalar-native": 5,
    nested: [[1, 2]],
    "empty-list": [],
    null: null,
  });
  add("SPIKE_ARRAY_REAL", { native: [1.5, 0.25], strings: ["2.5"], invalid: ["x"], "empty-list": [], null: null });
  add("SPIKE_ARRAY_STRING", { native: ["b", "a", "a"], numbers: [1, 2], "with-comma": ["a,b", "c"], "scalar-string": "a", "empty-list": [], null: null });
  add("SPIKE_ARRAY_TIMESTAMP", {
    "offset-+0100": ["2026-12-24 10:00:00 +0100"],
    "iso-Z": ["2026-12-24T10:00:00Z"],
    invalid: ["bad"],
    "empty-list": [],
    null: null,
  });
  add("SPIKE_VARCHAR_MULTI", { order: ["b", "a"], duplicates: ["a", "a"], "scalar-string": "single", "empty-list": [], null: null });
  add("SPIKE_CONTROLLEDVOCABULARY_MULTI", {
    order: ["OFFICIAL_2", "OFFICIAL_1"],
    duplicates: ["OFFICIAL_1", "OFFICIAL_1"],
    unofficial: ["UNOFFICIAL_1"],
    unknown: ["NOT_A_TERM"],
    "empty-list": [],
    null: null,
  });
  add("SPIKE_SAMPLE_MULTI", { order: [parent2, parent1], duplicates: [parent1, parent1], identifiers: [`${PROJ_A}/SPIKE_PARENT_2`], "empty-list": [], null: null });
  add("SPIKE_ARRAY_INTEGER_MULTI", { "list-of-lists": [[1, 2], [3]], "flat-list": [1, 2], "empty-list": [], null: null });
  add("SPIKE_PATTERN", { match: "SP-7", violation: "XX-7", empty: "" });
  add("SPIKE_UNIQUE", { "same-as-SPIKE_OBJ_ALL": "unique-1", different: "unique-matrix" });
  add("SPIKE_DYNAMIC", { write: "manual value" });
  add("SPIKE_MANDATORY", { null: null, empty: "", restore: "required value" });
  return cases;
}

// Run ----------------------------------------------------------------------------------------------

interface Row {
  property: string;
  case: string;
  sent: unknown;
  ok: boolean;
  error?: string;
  readBack?: unknown;
}

const truncate = (v: unknown): unknown => (typeof v === "string" && v.length > 200 ? `${v.slice(0, 40)}… (${v.length} chars)` : v);

await c.login();
const rows: Row[] = [];
const notes: string[] = [];
try {
  // 1. Raw read --------------------------------------------------------------------------------
  await readSample(`${PROJ_A}/SPIKE_OBJ_ALL`, PROPS_FO, cap("read-SPIKE_OBJ_ALL-properties"));
  await readSample(
    `${PROJ_A}/SPIKE_OBJ_ALL`,
    t("sample.fetchoptions.SampleFetchOptions", { properties: t("property.fetchoptions.PropertyFetchOptions"), sampleProperties: t("sample.fetchoptions.SampleFetchOptions") }),
    cap("read-SPIKE_OBJ_ALL-properties-and-sampleProperties"),
  );

  notes.push(...(await ensureExtraProperties()));

  // Matrix object -------------------------------------------------------------------------------
  if (!(await readSample(MATRIX))) {
    await c.call(
      "createSamples",
      [
        [
          t("sample.create.SampleCreation", {
            typeId: typeId("SPIKE_ALL_TYPES"),
            code: "SPIKE_PROPS_MATRIX",
            spaceId: t("space.id.SpacePermId", { permId: "SPIKE_A" }),
            projectId: t("project.id.ProjectIdentifier", { identifier: PROJ_A }),
            experimentId: t("experiment.id.ExperimentIdentifier", { identifier: `${PROJ_A}/SPIKE_COLL_A` }),
            properties: { SPIKE_MANDATORY: "required value" },
          }),
        ],
      ],
      cap("setup-create-SPIKE_PROPS_MATRIX"),
    );
  }

  // Mandatory missing on create
  if (!(await readSample(`${PROJ_A}/SPIKE_PROPS_NO_MANDATORY`))) {
    try {
      await c.call(
        "createSamples",
        [
          [
            t("sample.create.SampleCreation", {
              typeId: typeId("SPIKE_ALL_TYPES"),
              code: "SPIKE_PROPS_NO_MANDATORY",
              spaceId: t("space.id.SpacePermId", { permId: "SPIKE_A" }),
              projectId: t("project.id.ProjectIdentifier", { identifier: PROJ_A }),
              experimentId: t("experiment.id.ExperimentIdentifier", { identifier: `${PROJ_A}/SPIKE_COLL_A` }),
              properties: {},
            }),
          ],
        ],
        cap("special-create-without-mandatory"),
      );
      rows.push({ property: "SPIKE_MANDATORY", case: "missing-on-create", sent: {}, ok: true });
    } catch (e) {
      rows.push({ property: "SPIKE_MANDATORY", case: "missing-on-create", sent: {}, ok: false, error: errText(e) });
    }
  }

  const p1 = (await readSample(`${PROJ_A}/SPIKE_PARENT_1`))!.permId.permId;
  const p2 = (await readSample(`${PROJ_A}/SPIKE_PARENT_2`))!.permId.permId;

  // 2. Write matrix ------------------------------------------------------------------------------
  for (const k of buildCases(p1, p2)) {
    const name = `write-${k.property}-${k.name}`;
    let row: Row;
    try {
      await c.call("updateSamples", [[t("sample.update.SampleUpdate", { sampleId: objectId(MATRIX), properties: { [k.property]: k.value } })]], cap(name));
      row = { property: k.property, case: k.name, sent: truncate(k.value), ok: true };
    } catch (e) {
      row = { property: k.property, case: k.name, sent: truncate(k.value), ok: false, error: errText(e).slice(0, 400) };
    }
    const back = await readSample(MATRIX);
    row.readBack = truncate(back?.properties[k.property] ?? "<absent>");
    rows.push(row);
  }

  // 3. Update semantics -------------------------------------------------------------------------
  await c.call("updateSamples", [[t("sample.update.SampleUpdate", { sampleId: objectId(MATRIX), properties: { SPIKE_VARCHAR: "keep me", SPIKE_INTEGER: 1 } })]]);
  const before = await readSample(MATRIX, PROPS_FO, cap("semantics-1-before"));
  await c.call("updateSamples", [[t("sample.update.SampleUpdate", { sampleId: objectId(MATRIX), properties: { SPIKE_INTEGER: 2 } })]], cap("semantics-2-update-one"));
  const afterOne = await readSample(MATRIX, PROPS_FO, cap("semantics-3-after-one"));
  await c.call("updateSamples", [[t("sample.update.SampleUpdate", { sampleId: objectId(MATRIX), properties: {} })]], cap("semantics-4-empty-properties"));
  const afterEmpty = await readSample(MATRIX, PROPS_FO, cap("semantics-5-after-empty"));
  await c.call("updateSamples", [[t("sample.update.SampleUpdate", { sampleId: objectId(MATRIX) })]], cap("semantics-6-no-properties-field"));
  const afterNone = await readSample(MATRIX, PROPS_FO, cap("semantics-7-after-no-properties-field"));
  rows.push({
    property: "(semantics)",
    case: "update-one-property",
    sent: { SPIKE_INTEGER: 2 },
    ok: true,
    readBack: { SPIKE_VARCHAR: afterOne?.properties.SPIKE_VARCHAR, SPIKE_INTEGER: afterOne?.properties.SPIKE_INTEGER, propertyCount: `${Object.keys(before!.properties).length} → ${Object.keys(afterOne!.properties).length}` },
  });
  rows.push({
    property: "(semantics)",
    case: "empty-properties-map",
    sent: {},
    ok: true,
    readBack: { sameValues: JSON.stringify(afterEmpty?.properties) === JSON.stringify(afterOne?.properties), modificationDateChanged: afterEmpty?.modificationDate !== afterOne?.modificationDate },
  });
  rows.push({
    property: "(semantics)",
    case: "no-properties-field",
    sent: "(field omitted)",
    ok: true,
    readBack: { sameValues: JSON.stringify(afterNone?.properties) === JSON.stringify(afterEmpty?.properties), modificationDateChanged: afterNone?.modificationDate !== afterEmpty?.modificationDate },
  });

  // Internal property codes ($ prefix?) ---------------------------------------------------------
  const types = await c.call<{ objects: { code: string; managedInternally: boolean; dataType: string }[] }>(
    "searchPropertyTypes",
    [t("property.search.PropertyTypeSearchCriteria"), t("property.fetchoptions.PropertyTypeFetchOptions")],
    cap("internal-codes-searchPropertyTypes"),
  );
  const internal = types.objects.filter((p) => p.managedInternally);
  rows.push({
    property: "(internal codes)",
    case: "managedInternally",
    sent: null,
    ok: true,
    readBack: {
      total: types.objects.length,
      managedInternally: internal.length,
      withDollar: types.objects.filter((p) => p.code.startsWith("$")).map((p) => p.code),
      internalSample: internal.slice(0, 8).map((p) => p.code),
    },
  });
} finally {
  await c.logout();
}

c.writeCapture(cap("_matrix"), { notes, rows });
const failed = rows.filter((r) => !r.ok).length;
console.log(`rows ${rows.length}, rejected ${failed}, notes: ${notes.join("; ") || "none"}`);
