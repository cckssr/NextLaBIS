/**
 * AP4: checks the property codecs of nextapp (read-only import, nothing in nextapp changes)
 * against the real server.
 *
 * 1. parse() every raw value the server returned (SPIKE_OBJ_ALL and every read-back of the write
 *    matrix in captures/props/_matrix.json).
 * 2. serialize() the parsed value, write it to SPIKE_PROPS_MATRIX, read it back and compare with
 *    the original raw value (round trip).
 *
 * Output: captures/props/_codecs.json.
 *
 *   npm run codec-check   (after npm run property-matrix)
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { getPropertyCodec } from "../../../nextapp/src/lib/properties/codecRegistry";
import type { PropertyDataType, RawPropertyValue } from "../../../nextapp/src/lib/properties/model";
import { OpenBisRpcError, RpcClient, SPIKE_ROOT, errorText, loadEnv } from "./rpc.js";

const c = new RpcClient(loadEnv());
const t = (type: string, fields: Record<string, unknown> = {}) => ({ "@type": `as.dto.${type}`, ...fields });
const MATRIX = "/SPIKE_A/SPIKE_PROJ_A/SPIKE_PROPS_MATRIX";

/** Property code → (data type in nextapp terms, multiValue). */
const PROPERTIES: Record<string, { dataType: PropertyDataType; multiValue?: boolean }> = {
  SPIKE_INTEGER: { dataType: "INTEGER" },
  SPIKE_REAL: { dataType: "REAL" },
  SPIKE_BOOLEAN: { dataType: "BOOLEAN" },
  SPIKE_VARCHAR: { dataType: "VARCHAR" },
  SPIKE_MULTILINE_VARCHAR: { dataType: "MULTILINE_VARCHAR" },
  SPIKE_HYPERLINK: { dataType: "HYPERLINK" },
  SPIKE_DATE: { dataType: "DATE" },
  SPIKE_TIMESTAMP: { dataType: "TIMESTAMP" },
  SPIKE_CONTROLLEDVOCABULARY: { dataType: "CONTROLLEDVOCABULARY" },
  SPIKE_SAMPLE: { dataType: "OBJECT" },
  SPIKE_XML: { dataType: "XML" },
  SPIKE_JSON: { dataType: "JSON" },
  SPIKE_ARRAY_INTEGER: { dataType: "ARRAY_INTEGER" },
  SPIKE_ARRAY_REAL: { dataType: "ARRAY_REAL" },
  SPIKE_ARRAY_STRING: { dataType: "ARRAY_STRING" },
  SPIKE_ARRAY_TIMESTAMP: { dataType: "ARRAY_TIMESTAMP" },
  SPIKE_VARCHAR_MULTI: { dataType: "VARCHAR", multiValue: true },
  SPIKE_CONTROLLEDVOCABULARY_MULTI: { dataType: "CONTROLLEDVOCABULARY", multiValue: true },
  SPIKE_SAMPLE_MULTI: { dataType: "OBJECT", multiValue: true },
};

interface Row {
  property: string;
  source: string;
  raw: unknown;
  codec: "none" | "ok";
  parsed?: unknown;
  parseError?: string;
  serialized?: unknown;
  serverAccepted?: boolean;
  serverError?: string;
  readBack?: unknown;
  roundTrip?: "equal" | "normalised" | "n/a";
}

const codecFor = (code: string) => {
  const p = PROPERTIES[code];
  return getPropertyCodec({ code, label: code, dataType: p.dataType, multiValue: p.multiValue });
};

// Inputs ------------------------------------------------------------------------------------------
const objAll = Object.values(
  JSON.parse(readFileSync(join(SPIKE_ROOT, "captures/props/read-SPIKE_OBJ_ALL-properties.json"), "utf8")).response.result as Record<string, { properties: Record<string, unknown> }>,
)[0];
const matrix = JSON.parse(readFileSync(join(SPIKE_ROOT, "captures/props/_matrix.json"), "utf8")) as { rows: { property: string; case: string; ok: boolean; readBack?: unknown }[] };

const inputs: { property: string; source: string; raw: unknown }[] = [];
for (const [code, raw] of Object.entries(objAll.properties)) if (code in PROPERTIES) inputs.push({ property: code, source: "SPIKE_OBJ_ALL", raw });
const seen = new Set(inputs.map((i) => `${i.property}=${JSON.stringify(i.raw)}`));
for (const r of matrix.rows) {
  if (!(r.property in PROPERTIES) || !r.ok || r.readBack === "<absent>" || (typeof r.readBack === "string" && r.readBack.includes("chars)"))) continue;
  const key = `${r.property}=${JSON.stringify(r.readBack)}`;
  if (seen.has(key)) continue;
  seen.add(key);
  inputs.push({ property: r.property, source: `matrix:${r.case}`, raw: r.readBack });
}

// Run ---------------------------------------------------------------------------------------------
await c.login();
const rows: Row[] = [];
try {
  for (const input of inputs) {
    const codec = codecFor(input.property);
    const row: Row = { property: input.property, source: input.source, raw: input.raw, codec: codec ? "ok" : "none" };
    rows.push(row);
    if (!codec) continue;
    const parsed = codec.parse(input.raw as RawPropertyValue);
    if (!parsed.ok) {
      row.parseError = parsed.error;
      continue;
    }
    row.parsed = parsed.value;
    row.serialized = codec.serialize(parsed.value);
    try {
      await c.call("updateSamples", [[t("sample.update.SampleUpdate", { sampleId: t("sample.id.SampleIdentifier", { identifier: MATRIX }), properties: { [input.property]: row.serialized } })]]);
      row.serverAccepted = true;
    } catch (e) {
      row.serverAccepted = false;
      row.serverError = (e instanceof OpenBisRpcError ? e.rpcError.message : errorText(e)).slice(0, 300);
      continue;
    }
    const m = await c.call<Record<string, { properties: Record<string, unknown> }>>("getSamples", [
      [t("sample.id.SampleIdentifier", { identifier: MATRIX })],
      t("sample.fetchoptions.SampleFetchOptions", { properties: t("property.fetchoptions.PropertyFetchOptions") }),
    ]);
    row.readBack = Object.values(m)[0].properties[input.property];
    row.roundTrip = JSON.stringify(row.readBack) === JSON.stringify(input.raw) ? "equal" : "normalised";
  }
} finally {
  await c.logout();
}

c.writeCapture({ pkg: "props", name: "_codecs" }, rows);
const count = (f: (r: Row) => boolean) => rows.filter(f).length;
console.log(
  `inputs ${rows.length}; no codec ${count((r) => r.codec === "none")}; parse errors ${count((r) => !!r.parseError)}; server rejected ${count((r) => r.serverAccepted === false)}; normalised ${count((r) => r.roundTrip === "normalised")}`,
);
