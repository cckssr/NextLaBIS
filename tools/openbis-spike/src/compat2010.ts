/**
 * 20.10 vs 7.1: the same probes against both targets, for analysis/compatibility-2010.md.
 *
 *   npm run compat                       # 7.1  -> captures/compat/
 *   OPENBIS_TARGET=20.10 npm run compat  # 20.10 -> captures-2010/compat/
 *
 * Needs the seed (SPIKE_OBJ_ALL, SPIKE_OBJ_B, SPIKE_COLL_A/B). Every probe that changes data puts the
 * old value back at the end. A summary of all probes goes to <captures>/compat/_summary.json.
 */
import { OpenBisRpcError, RpcClient, TARGET, errorText, loadEnv } from "./rpc.js";

const env = loadEnv();
const c = new RpcClient(env);
const t = (type: string, fields: Record<string, unknown> = {}) => ({ "@type": `as.dto.${type}`, ...fields });
const cap = (name: string) => ({ pkg: "compat", name });
const summary: Record<string, unknown> = { target: TARGET };

const PROJ_A = "/SPIKE_A/SPIKE_PROJ_A";
const OBJ_ALL = t("sample.id.SampleIdentifier", { identifier: `${PROJ_A}/SPIKE_OBJ_ALL` });
const OBJ_B_ID = "/SPIKE_B/SPIKE_PROJ_B/SPIKE_OBJ_B";
const PROPS_FO = t("sample.fetchoptions.SampleFetchOptions", { properties: t("property.fetchoptions.PropertyFetchOptions") });

type Sample = { permId: { permId: string }; identifier: { identifier: string }; properties: Record<string, unknown>; modificationDate: number };

/** Runs one probe: stores { ok, value } or { ok: false, error } under its name. */
async function probe<T>(name: string, fn: () => Promise<T>): Promise<T | undefined> {
  try {
    const value = await fn();
    summary[name] = { ok: true, value };
    console.log(`ok  ${name}: ${JSON.stringify(value)?.slice(0, 200)}`);
    return value;
  } catch (e) {
    const error = e instanceof OpenBisRpcError ? e.rpcError.message : errorText(e);
    summary[name] = { ok: false, error: error.split("\n")[0].slice(0, 400) };
    console.log(`ERR ${name}: ${error.split("\n")[0].slice(0, 200)}`);
    return undefined;
  }
}

const getObj = async (id: unknown, name?: string): Promise<Sample> => {
  const r = await c.call<Record<string, Sample>>("getSamples", [[id], PROPS_FO], name ? cap(name) : undefined);
  const s = Object.values(r ?? {})[0];
  if (!s) throw new Error("object not found");
  return s;
};
const setProps = (id: unknown, properties: Record<string, unknown>, name: string) =>
  c.call("updateSamples", [[t("sample.update.SampleUpdate", { sampleId: id, properties })]], cap(name));

// 1. Before login: version detection ----------------------------------------------------------
await probe("prelogin-getServerPublicInformation", () => c.raw<Record<string, string>>("getServerPublicInformation", [], cap("prelogin-getServerPublicInformation")));
await probe("prelogin-getMajorMinorVersion", async () => ({
  major: await c.raw<number>("getMajorVersion", [], cap("prelogin-getMajorVersion")),
  minor: await c.raw<number>("getMinorVersion", [], cap("prelogin-getMinorVersion")),
}));
await probe("prelogin-eln-version.txt", async () => (await (await fetch(env.url + "/openbis/webapp/eln-lims/version.txt")).text()).trim());
await probe("prelogin-afs-store-visible", async () => {
  const res = await fetch(env.url + "/afs-server/api?method=list");
  return res.status;
});

await c.login();
try {
  // 2. After login: version, capabilities --------------------------------------------------------
  await probe("serverInformation-version-keys", async () => {
    const info = await c.call<Record<string, string | null>>("getServerInformation", [], cap("getServerInformation"));
    const pick = ["openbis-version", "api-version", "project-samples-enabled", "enabled-technologies", "personal-access-tokens-enabled", "authentication-service", "archiving-configured"];
    return Object.fromEntries(pick.map((k) => [k, info[k] ?? null]));
  });
  await probe("session-fields", async () => {
    const s = await c.call<Record<string, unknown>>("getSessionInformation", [], cap("getSessionInformation"));
    return Object.keys(s).sort();
  });

  // 3. Raw property values of SPIKE_OBJ_ALL --------------------------------------------------------
  const before = await probe("raw-property-values", async () => (await getObj(OBJ_ALL, "getSamples-OBJ_ALL-properties")).properties);
  const keep = (before ?? {}) as Record<string, unknown>;

  // TIMESTAMP zone: write +0100 and +0530, read back.
  await probe("timestamp-roundtrip", async () => {
    const out: Record<string, unknown> = {};
    for (const v of ["2026-12-23 12:34:56 +0100", "2026-07-01 08:00:00 +0530", "2026-12-23 12:34:56"]) {
      await setProps(OBJ_ALL, { SPIKE_TIMESTAMP: v }, `timestamp-write-${out ? Object.keys(out).length : 0}`);
      out[v] = (await getObj(OBJ_ALL)).properties.SPIKE_TIMESTAMP;
    }
    return out;
  });
  await probe("date-roundtrip", async () => {
    await setProps(OBJ_ALL, { SPIKE_DATE: "2026-12-23" }, "date-write");
    return (await getObj(OBJ_ALL)).properties.SPIKE_DATE;
  });

  // 4. Write forms: null / "" / unset, single property update ---------------------------------------
  await probe("write-null-empty-unset", async () => {
    const out: Record<string, unknown> = {};
    await setProps(OBJ_ALL, { SPIKE_VARCHAR: "" }, "varchar-empty");
    out.afterEmpty = (await getObj(OBJ_ALL)).properties.SPIKE_VARCHAR ?? "<absent>";
    await setProps(OBJ_ALL, { SPIKE_VARCHAR: "x" }, "varchar-x");
    await setProps(OBJ_ALL, { SPIKE_VARCHAR: null }, "varchar-null");
    out.afterNull = (await getObj(OBJ_ALL)).properties.SPIKE_VARCHAR ?? "<absent>";
    await setProps(OBJ_ALL, { SPIKE_VARCHAR: "x" }, "varchar-x2");
    await setProps(OBJ_ALL, {}, "properties-empty-map");
    out.afterEmptyMap = (await getObj(OBJ_ALL)).properties.SPIKE_VARCHAR ?? "<absent>";
    return out;
  });
  await probe("single-property-update-keeps-others", async () => {
    await setProps(OBJ_ALL, { SPIKE_VARCHAR: "only this" }, "single-update");
    const after = (await getObj(OBJ_ALL)).properties;
    return { integerKept: after.SPIKE_INTEGER === keep.SPIKE_INTEGER, keys: Object.keys(after).length, keysBefore: Object.keys(keep).length };
  });
  await probe("integer-as-number-and-string", async () => {
    await setProps(OBJ_ALL, { SPIKE_INTEGER: 7 }, "integer-number");
    const a = (await getObj(OBJ_ALL)).properties.SPIKE_INTEGER;
    await setProps(OBJ_ALL, { SPIKE_INTEGER: "8" }, "integer-string");
    const b = (await getObj(OBJ_ALL)).properties.SPIKE_INTEGER;
    return { sentNumber7: a, sentString8: b };
  });
  await probe("boolean-forms", async () => {
    await setProps(OBJ_ALL, { SPIKE_BOOLEAN: false }, "boolean-false");
    return (await getObj(OBJ_ALL)).properties.SPIKE_BOOLEAN;
  });

  // 5. Features 20.10 lacks: multiValue, pattern, unique (silently ignored or rejected?) ------------
  await probe("multivalue-propertytype", async () => {
    const r = await c.call<Record<string, Record<string, unknown>>>(
      "getPropertyTypes",
      [[t("property.id.PropertyTypePermId", { permId: "SPIKE_VARCHAR_MULTI" })], t("property.fetchoptions.PropertyTypeFetchOptions")],
      cap("getPropertyTypes-multi"),
    );
    const p = Object.values(r ?? {})[0];
    return { multiValue: p?.multiValue ?? "<field absent>" };
  });
  await probe("multivalue-write-array", async () => {
    await setProps(OBJ_ALL, { SPIKE_VARCHAR_MULTI: ["first", "second"] }, "multivalue-array");
    return (await getObj(OBJ_ALL)).properties.SPIKE_VARCHAR_MULTI;
  });
  await probe("multivalue-write-comma-string", async () => {
    await setProps(OBJ_ALL, { SPIKE_VARCHAR_MULTI: "first, second" }, "multivalue-comma-string");
    return (await getObj(OBJ_ALL)).properties.SPIKE_VARCHAR_MULTI;
  });
  await probe("pattern-assignment-fields", async () => {
    const r = await c.call<Record<string, { propertyAssignments: Record<string, unknown>[] }>>(
      "getSampleTypes",
      [[t("entitytype.id.EntityTypePermId", { permId: "SPIKE_ALL_TYPES", entityKind: "SAMPLE" })], t("sample.fetchoptions.SampleTypeFetchOptions", { propertyAssignments: t("property.fetchoptions.PropertyAssignmentFetchOptions", { propertyType: t("property.fetchoptions.PropertyTypeFetchOptions") }) })],
      cap("getSampleTypes-assignments"),
    );
    const pa = Object.values(r ?? {})[0]?.propertyAssignments ?? [];
    const find = (code: string) => pa.find((a) => (a.propertyType as { code?: string } | undefined)?.code === code);
    const p = find("SPIKE_PATTERN");
    const u = find("SPIKE_UNIQUE");
    return { pattern: p?.pattern ?? "<absent>", patternType: p?.patternType ?? "<absent>", unique: u?.unique ?? "<absent>" };
  });
  await probe("pattern-violation", async () => {
    await setProps(OBJ_ALL, { SPIKE_PATTERN: "does-not-match" }, "pattern-violation");
    return (await getObj(OBJ_ALL)).properties.SPIKE_PATTERN;
  });
  await probe("unique-violation", async () => {
    await setProps(t("sample.id.SampleIdentifier", { identifier: OBJ_B_ID }), { SPIKE_UNIQUE: String(keep.SPIKE_UNIQUE ?? "unique-1") }, "unique-violation");
    return (await getObj(t("sample.id.SampleIdentifier", { identifier: OBJ_B_ID }))).properties.SPIKE_UNIQUE;
  });
  await setProps(t("sample.id.SampleIdentifier", { identifier: OBJ_B_ID }), { SPIKE_UNIQUE: null }, "unique-reset").catch(() => undefined);

  // 6. Internal codes: $NAME vs NAME --------------------------------------------------------------
  await probe("internal-property-codes", async () => {
    const r = await c.call<Record<string, { code: string }>>(
      "getPropertyTypes",
      [["$NAME", "NAME", "$DOCUMENT", "DOCUMENT"].map((permId) => t("property.id.PropertyTypePermId", { permId })), t("property.fetchoptions.PropertyTypeFetchOptions")],
      cap("getPropertyTypes-internal-codes"),
    );
    return Object.fromEntries(Object.entries(r ?? {}).map(([k, v]) => [k, v.code]));
  });
  await probe("search-by-$NAME-and-NAME", async () => {
    const out: Record<string, unknown> = {};
    for (const code of ["$NAME", "NAME"]) {
      try {
        const r = await c.call<{ totalCount: number }>(
          "searchSamples",
          [t("sample.search.SampleSearchCriteria", { criteria: [t("common.search.StringPropertySearchCriteria", { fieldName: code, fieldType: "PROPERTY", fieldValue: t("common.search.AnyStringValue") })] }), t("sample.fetchoptions.SampleFetchOptions")],
          cap(`search-property-${code.replace("$", "dollar-")}`),
        );
        out[code] = r.totalCount;
      } catch (e) {
        out[code] = `error: ${(e instanceof OpenBisRpcError ? e.rpcError.message : errorText(e)).split("\n")[0].slice(0, 160)}`;
      }
    }
    return out;
  });

  // 7. ELN service: getNextSequenceForType ------------------------------------------------------
  await probe("eln-getNextSequenceForType", () =>
    c.call(
      "executeCustomASService",
      [t("service.id.CustomASServiceCode", { permId: "as-eln-lims-api" }), t("service.CustomASServiceExecutionOptions", { parameters: { method: "getNextSequenceForType", sampleTypeCode: "ENTRY" } })],
      cap("eln-getNextSequenceForType"),
    ),
  );

  // 8. Move an object to a collection in another space ----------------------------------------------
  const objB = await probe("move-start", async () => (await getObj(t("sample.id.SampleIdentifier", { identifier: OBJ_B_ID }))).permId.permId);
  if (objB) {
    const id = t("sample.id.SamplePermId", { permId: objB });
    const fv = (value: unknown) => t("common.update.FieldUpdateValue", { isModified: true, value });
    await probe("move-collection-only", async () => {
      await c.call("updateSamples", [[t("sample.update.SampleUpdate", { sampleId: id, experimentId: fv(t("experiment.id.ExperimentIdentifier", { identifier: `${PROJ_A}/SPIKE_COLL_A` })) })]], cap("move-collection-only"));
      return (await getObj(id)).identifier.identifier;
    });
    await probe("move-space-project-collection", async () => {
      const cur = (await getObj(id)).identifier.identifier;
      if (cur.startsWith("/SPIKE_A/")) return `already moved: ${cur}`;
      await c.call(
        "updateSamples",
        [[t("sample.update.SampleUpdate", { sampleId: id, spaceId: fv(t("space.id.SpacePermId", { permId: "SPIKE_A" })), projectId: fv(t("project.id.ProjectIdentifier", { identifier: PROJ_A })), experimentId: fv(t("experiment.id.ExperimentIdentifier", { identifier: `${PROJ_A}/SPIKE_COLL_A` })) })]],
        cap("move-space-project-collection"),
      );
      return (await getObj(id)).identifier.identifier;
    });
    await probe("move-back", async () => {
      await c.call(
        "updateSamples",
        [[t("sample.update.SampleUpdate", { sampleId: id, spaceId: fv(t("space.id.SpacePermId", { permId: "SPIKE_B" })), projectId: fv(t("project.id.ProjectIdentifier", { identifier: "/SPIKE_B/SPIKE_PROJ_B" })), experimentId: fv(t("experiment.id.ExperimentIdentifier", { identifier: "/SPIKE_B/SPIKE_PROJ_B/SPIKE_COLL_B" })) })]],
        cap("move-back"),
      );
      return (await getObj(id)).identifier.identifier;
    });
  }

  // 9. Search: sort by property, count 0, error format ----------------------------------------------
  await probe("sort-by-property", async () => {
    const r = await c.call<{ objects: { code: string }[]; totalCount: number }>(
      "searchSamples",
      [
        t("sample.search.SampleSearchCriteria", { criteria: [t("sample.search.SampleTypeSearchCriteria", { criteria: [t("common.search.CodeSearchCriteria", { fieldValue: t("common.search.StringEqualToValue", { value: "SPIKE_ALL_TYPES" }) })] })] }),
        t("sample.fetchoptions.SampleFetchOptions", { sort: t("sample.fetchoptions.SampleSortOptions", { sortings: [t("common.fetchoptions.Sorting", { field: "PROPERTYSPIKE_VARCHAR", order: t("common.fetchoptions.SortOrder", { asc: true }), parameters: null })] }) }),
      ],
      cap("sort-by-property"),
    );
    return { totalCount: r.totalCount, codes: r.objects.map((o) => o.code) };
  });
  await probe("count-0", async () => {
    const r = await c.call<{ objects: unknown[]; totalCount: number }>(
      "searchSamples",
      [t("sample.search.SampleSearchCriteria", { criteria: [t("common.search.CodeSearchCriteria", { fieldValue: t("common.search.StringEqualToValue", { value: "NO_SUCH_CODE_XYZ" }) })] }), t("sample.fetchoptions.SampleFetchOptions", { count: 0 })],
      cap("count-0"),
    );
    return { totalCount: r.totalCount, objects: r.objects.length };
  });
  await probe("error-format", async () => {
    const res = await fetch(env.url + "/openbis/openbis/rmi-application-server-v3.json", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: "1", method: "getSamples", params: [c.sessionToken, [{ "@id": 0, "@type": "as.dto.sample.id.SampleIdentifier", identifier: "/NO/SUCH" }], { "@id": 1, "@type": "as.dto.sample.fetchoptions.SampleFetchOptions" }] }),
    });
    const notFound = (await res.json()) as unknown;
    const bad = await c
      .call("updateSamples", [[t("sample.update.SampleUpdate", { sampleId: t("sample.id.SampleIdentifier", { identifier: "/NO/SUCH/OBJECT" }), properties: {} })]], cap("error-update-missing"))
      .catch((e: unknown) => (e instanceof OpenBisRpcError ? e.rpcError : errorText(e)));
    const err = bad as { code?: number; message?: string; data?: Record<string, unknown> };
    return { getMissing: notFound, updateMissing: { code: err.code, message: err.message?.slice(0, 300), dataKeys: err.data ? Object.keys(err.data).sort() : null } };
  });
  await probe("getRights", async () => {
    const r = await c.call<Record<string, { rights: string[] }>>("getRights", [[OBJ_ALL, t("experiment.id.ExperimentIdentifier", { identifier: `${PROJ_A}/SPIKE_COLL_A` })], t("rights.fetchoptions.RightsFetchOptions")], cap("getRights-admin"));
    return Object.fromEntries(Object.entries(r ?? {}).map(([k, v]) => [k, v.rights]));
  });

  // Restore the values the probes changed.
  const restore: Record<string, unknown> = {};
  for (const k of ["SPIKE_TIMESTAMP", "SPIKE_DATE", "SPIKE_VARCHAR", "SPIKE_INTEGER", "SPIKE_BOOLEAN", "SPIKE_PATTERN", "SPIKE_VARCHAR_MULTI"]) restore[k] = k in keep ? keep[k] : null;
  await probe("restore", () => setProps(OBJ_ALL, restore, "restore"));
} finally {
  c.writeCapture(cap("_summary"), summary);
  await c.logout();
}
