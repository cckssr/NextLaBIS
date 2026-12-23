/**
 * AP7: search criteria, sorting, paging, global search and object kind modifications on the seed.
 *
 * Writes captures/search/*.json and captures/search/_summary.json.
 *
 *   npm run search-criteria
 */
import { OpenBisRpcError, RpcClient, errorText, loadEnv } from "./rpc.js";

const c = new RpcClient(loadEnv());
const t = (type: string, fields: Record<string, unknown> = {}) => ({ "@type": `as.dto.${type}`, ...fields });
const code = (value: string) => t("common.search.CodeSearchCriteria", { fieldName: "code", fieldType: "ATTRIBUTE", fieldValue: t("common.search.StringEqualToValue", { value }) });
const spikeOnly = t("common.search.CodeSearchCriteria", { fieldName: "code", fieldType: "ATTRIBUTE", fieldValue: t("common.search.StringStartsWithValue", { value: "SPIKE_" }) });
const prop = (kind: string, name: string, value: unknown) => t(`common.search.${kind}`, { fieldName: name, fieldType: "PROPERTY", fieldValue: value });
const objects = (criteria: unknown[], operator = "AND") => t("sample.search.SampleSearchCriteria", { operator, criteria });
const sort = (field: string, asc = true) => t("sample.fetchoptions.SampleSortOptions", { sortings: [t("common.fetchoptions.Sorting", { field, order: t("common.fetchoptions.SortOrder", { asc }), parameters: null })] });
const fo = (fields: Record<string, unknown> = {}) => t("sample.fetchoptions.SampleFetchOptions", { properties: t("property.fetchoptions.PropertyFetchOptions"), ...fields });

const PROJ_A = "/SPIKE_A/SPIKE_PROJ_A";

interface Row {
  step: string;
  ok: boolean;
  totalCount?: number;
  returned?: number;
  codes?: string[];
  error?: string;
  durationMs?: number;
  note?: unknown;
}
const rows: Row[] = [];
let n = 0;

interface Found {
  code: string;
  properties?: Record<string, unknown>;
}

async function search(step: string, criteria: unknown, fetchOptions: unknown = fo(), method = "searchSamples"): Promise<{ objects: Found[]; totalCount: number } | undefined> {
  const started = Date.now();
  try {
    const r = await c.call<{ objects: Found[]; totalCount: number }>(method, [criteria, fetchOptions], { pkg: "search", name: `${String(++n).padStart(2, "0")}-${step}` });
    rows.push({ step, ok: true, totalCount: r.totalCount, returned: r.objects.length, codes: r.objects.map((o) => o.code).slice(0, 25), durationMs: Date.now() - started });
    return r;
  } catch (e) {
    rows.push({ step, ok: false, error: (e instanceof OpenBisRpcError ? e.rpcError.message : errorText(e)).replace(/\s+/g, " ").slice(0, 300) });
    return undefined;
  }
}

await c.login();
try {
  // 1. Criteria --------------------------------------------------------------------------------
  await search("by-type", objects([spikeOnly, t("sample.search.SampleTypeSearchCriteria", { criteria: [code("SPIKE_ALL_TYPES")] })]));
  await search("by-string-property-contains", objects([prop("StringPropertySearchCriteria", "SPIKE_VARCHAR", t("common.search.StringContainsValue", { value: "plain" }))]));
  await search("by-string-property-contains-case", objects([prop("StringPropertySearchCriteria", "SPIKE_VARCHAR", t("common.search.StringContainsValue", { value: "PLAIN" }))]));
  await search("by-strictly-string-property", objects([prop("StrictlyStringPropertySearchCriteria", "SPIKE_VARCHAR", t("common.search.StringContainsValue", { value: "plain" }))]));
  await search("by-number-range", objects([
    prop("NumberPropertySearchCriteria", "SPIKE_INTEGER", t("common.search.NumberGreaterThanOrEqualToValue", { value: 40 })),
    prop("NumberPropertySearchCriteria", "SPIKE_INTEGER", t("common.search.NumberLessThanValue", { value: 50 })),
  ]));
  await search("by-number-range-real", objects([prop("NumberPropertySearchCriteria", "SPIKE_REAL", t("common.search.NumberGreaterThanValue", { value: 3 }))]));
  await search("by-number-on-string-property", objects([prop("NumberPropertySearchCriteria", "SPIKE_VARCHAR", t("common.search.NumberGreaterThanValue", { value: 3 }))]));
  await search("by-date-property-range", objects([
    prop("DatePropertySearchCriteria", "SPIKE_DATE", t("common.search.DateLaterThanOrEqualToValue", { value: "2026-12-01" })),
    prop("DatePropertySearchCriteria", "SPIKE_DATE", t("common.search.DateEarlierThanOrEqualToValue", { value: "2026-12-31" })),
  ]));
  await search("by-timestamp-property", objects([prop("DatePropertySearchCriteria", "SPIKE_TIMESTAMP", t("common.search.DateLaterThanValue", { value: "2026-12-23 11:00:00" }))]));
  await search("by-vocabulary-term", objects([prop("ControlledVocabularyPropertySearchCriteria", "SPIKE_CONTROLLEDVOCABULARY", "OFFICIAL_1")]));
  await search("by-vocabulary-term-as-string", objects([prop("StringPropertySearchCriteria", "SPIKE_CONTROLLEDVOCABULARY", t("common.search.StringEqualToValue", { value: "OFFICIAL_1" }))]));
  await search("by-multi-vocabulary-term", objects([prop("StringPropertySearchCriteria", "SPIKE_CONTROLLEDVOCABULARY_MULTI", t("common.search.StringEqualToValue", { value: "OFFICIAL_2" }))]));
  await search("by-boolean", objects([prop("BooleanPropertySearchCriteria", "SPIKE_BOOLEAN", true)]));
  await search("by-object-property", objects([t("common.search.SamplePropertySearchCriteria", { fieldName: "SPIKE_SAMPLE", fieldType: "PROPERTY", delegate: objects([t("common.search.PermIdSearchCriteria", { fieldName: "perm_id", fieldType: "ATTRIBUTE", fieldValue: t("common.search.StringEqualToValue", { value: "20261223214009443-108" }) })]) })]));
  await search("by-any-property", objects([t("common.search.AnyPropertySearchCriteria", { fieldName: "any", fieldType: "ANY_PROPERTY", fieldValue: t("common.search.StringContainsValue", { value: "plain" }) })]));
  const yesterday = Date.now() - 24 * 3600 * 1000;
  await search("by-registration-date", objects([spikeOnly, t("common.search.RegistrationDateSearchCriteria", { fieldName: "registration_date", fieldType: "ATTRIBUTE", fieldValue: t("common.search.DateObjectLaterThanOrEqualToValue", { value: yesterday }) })]));
  await search("by-registration-date-string", objects([spikeOnly, t("common.search.RegistrationDateSearchCriteria", { fieldName: "registration_date", fieldType: "ATTRIBUTE", fieldValue: t("common.search.DateLaterThanOrEqualToValue", { value: "2026-12-23" }) })]));
  await search("by-modification-date", objects([spikeOnly, t("common.search.ModificationDateSearchCriteria", { fieldName: "modification_date", fieldType: "ATTRIBUTE", fieldValue: t("common.search.DateObjectLaterThanOrEqualToValue", { value: Date.now() - 3600 * 1000 }) })]));
  await search("by-space", objects([t("space.search.SpaceSearchCriteria", { criteria: [code("SPIKE_B")] })]));
  await search("by-project", objects([t("project.search.ProjectSearchCriteria", { criteria: [code("SPIKE_PROJ_A")] })]));
  await search("by-collection", objects([t("experiment.search.ExperimentSearchCriteria", { criteria: [t("common.search.IdentifierSearchCriteria", { fieldName: "identifier", fieldType: "ATTRIBUTE", fieldValue: t("common.search.StringEqualToValue", { value: `${PROJ_A}/SPIKE_COLL_A` }) })] })]));
  await search("without-collection", objects([spikeOnly, t("experiment.search.NoExperimentSearchCriteria")]));
  await search("by-parent", objects([t("sample.search.SampleParentsSearchCriteria", { criteria: [code("SPIKE_PARENT_1")] })]));
  await search("by-child", objects([t("sample.search.SampleChildrenSearchCriteria", { criteria: [code("SPIKE_CHILD")] })]));
  await search("or-operator", objects([code("SPIKE_PARENT_1"), code("SPIKE_PARENT_2")], "OR"));
  await search("negation", objects([spikeOnly, t("sample.search.SampleSearchCriteria", { negated: true, operator: "AND", criteria: [t("space.search.SpaceSearchCriteria", { criteria: [code("SPIKE_A")] })] })]));

  // Sorting and paging ---------------------------------------------------------------------------
  await search("sort-code-asc", objects([spikeOnly]), fo({ sort: sort("CODE"), count: 5 }));
  await search("sort-code-desc", objects([spikeOnly]), fo({ sort: sort("CODE", false), count: 5 }));
  await search("sort-registration-date-desc", objects([spikeOnly]), fo({ sort: sort("REGISTRATION_DATE", false), count: 5 }));
  await search("sort-modification-date-desc", objects([spikeOnly]), fo({ sort: sort("MODIFICATION_DATE", false), count: 5 }));
  await search("sort-type", objects([spikeOnly]), fo({ sort: sort("TYPE"), count: 5 }));
  const byProp = await search("sort-property-integer-desc", objects([t("sample.search.SampleTypeSearchCriteria", { criteria: [code("SPIKE_ALL_TYPES")] })]), fo({ sort: sort("PROPERTYSPIKE_INTEGER", false) }));
  if (byProp) rows[rows.length - 1].note = byProp.objects.map((o) => `${o.code}=${String(o.properties?.SPIKE_INTEGER)}`);
  await search("sort-property-real-desc", objects([t("sample.search.SampleTypeSearchCriteria", { criteria: [code("SPIKE_ALL_TYPES")] })]), fo({ sort: sort("PROPERTYSPIKE_REAL", false) }));
  await search("sort-property-varchar", objects([t("sample.search.SampleTypeSearchCriteria", { criteria: [code("SPIKE_ALL_TYPES")] })]), fo({ sort: sort("PROPERTYSPIKE_VARCHAR") }));
  await search("sort-unknown-field", objects([spikeOnly]), fo({ sort: sort("NOPE"), count: 5 }));
  await search("page-from-0-count-5", objects([spikeOnly]), fo({ sort: sort("CODE"), from: 0, count: 5 }));
  await search("page-from-5-count-5", objects([spikeOnly]), fo({ sort: sort("CODE"), from: 5, count: 5 }));
  await search("page-from-beyond-end", objects([spikeOnly]), fo({ sort: sort("CODE"), from: 1000, count: 5 }));
  await search("count-0", objects([spikeOnly]), t("sample.fetchoptions.SampleFetchOptions", { count: 0 }));
  await search("page-without-sort", objects([spikeOnly]), fo({ from: 0, count: 3 }));

  // Other entity kinds with the same pattern
  await search("collections-by-project", t("experiment.search.ExperimentSearchCriteria", { criteria: [t("project.search.ProjectSearchCriteria", { criteria: [code("SPIKE_PROJ_A")] })] }), t("experiment.fetchoptions.ExperimentFetchOptions", { count: 0 }), "searchExperiments");

  // 2. Global search -----------------------------------------------------------------------------
  const globalFo = t("global.fetchoptions.GlobalSearchObjectFetchOptions", {
    match: t("global.fetchoptions.MatchFetchOptions"),
    sample: t("sample.fetchoptions.SampleFetchOptions", { type: t("sample.fetchoptions.SampleTypeFetchOptions") }),
    experiment: t("experiment.fetchoptions.ExperimentFetchOptions"),
    dataSet: t("dataset.fetchoptions.DataSetFetchOptions"),
    count: 20,
  });
  const global = async (step: string, value: string, kind = "StringContainsValue") => {
    const started = Date.now();
    try {
      const r = await c.call<{ totalCount: number; objects: { objectKind: string; objectIdentifier?: { identifier?: string; permId?: string }; match: string; score: number }[] }>(
        "searchGlobally",
        [t("global.search.GlobalSearchCriteria", { operator: "AND", criteria: [t("global.search.GlobalSearchTextCriteria", { fieldName: "anything", fieldType: "ANY_FIELD", fieldValue: t(`common.search.${kind}`, { value }) })] }), globalFo],
        { pkg: "search", name: `${String(++n).padStart(2, "0")}-${step}` },
      );
      rows.push({
        step,
        ok: true,
        totalCount: r.totalCount,
        returned: r.objects.length,
        durationMs: Date.now() - started,
        note: r.objects.slice(0, 8).map((o) => `${o.objectKind} ${o.objectIdentifier?.identifier ?? o.objectIdentifier?.permId} score=${o.score} match=${String(o.match).slice(0, 60)}`),
      });
    } catch (e) {
      rows.push({ step, ok: false, error: (e instanceof OpenBisRpcError ? e.rpcError.message : errorText(e)).replace(/\s+/g, " ").slice(0, 300) });
    }
  };
  await global("global-code-fragment", "PARENT");
  await global("global-property-text", "plain text");
  await global("global-permid", "20261223214011437-110");
  await global("global-code-exact", "SPIKE_OBJ_ALL", "StringContainsExactlyValue");
  await global("global-vocabulary-label", "Official");

  // 4. Object kind modifications -----------------------------------------------------------------
  const okm = (step: string) =>
    c.call<{ objects: { objectKind: string; operationKind: string; lastModificationTimeStamp: number }[] }>(
      "searchObjectKindModifications",
      [
        t("objectkindmodification.search.ObjectKindModificationSearchCriteria", {
          criteria: [
            t("objectkindmodification.search.ObjectKindCriteria", { objectKinds: ["SAMPLE", "EXPERIMENT", "PROJECT", "SPACE", "DATA_SET", "DELETION", "PROPERTY_TYPE", "VOCABULARY_TERM"] }),
            t("objectkindmodification.search.OperationKindCriteria", { operationKinds: ["CREATE_OR_DELETE", "UPDATE"] }),
          ],
        }),
        t("objectkindmodification.fetchoptions.ObjectKindModificationFetchOptions"),
      ],
      { pkg: "search", name: `${String(++n).padStart(2, "0")}-${step}` },
    );
  const before = await okm("objectKindModifications-before");
  await c.call("updateSamples", [[t("sample.update.SampleUpdate", { sampleId: t("sample.id.SampleIdentifier", { identifier: `${PROJ_A}/SPIKE_OBJ_ALL` }), properties: {} })]]);
  await c.call("updateExperiments", [[t("experiment.update.ExperimentUpdate", { experimentId: t("experiment.id.ExperimentIdentifier", { identifier: `${PROJ_A}/SPIKE_COLL_A` }), properties: {} })]]);
  const after = await okm("objectKindModifications-after-update");
  const fmt = (r: typeof before) => Object.fromEntries(r.objects.map((o) => [`${o.objectKind}/${o.operationKind}`, o.lastModificationTimeStamp]));
  const b = fmt(before);
  const a = fmt(after);
  rows.push({ step: "objectKindModifications", ok: true, returned: after.objects.length, note: { changed: Object.keys(a).filter((k) => a[k] !== b[k]), before: b, after: a } });
} finally {
  c.writeCapture({ pkg: "search", name: "_summary" }, rows);
  await c.logout();
}
for (const r of rows) console.log(`${r.ok ? "ok " : "ERR"} ${r.step}: ${r.ok ? `total=${r.totalCount} n=${r.returned} ${r.durationMs ?? ""}ms ${JSON.stringify(r.codes ?? "")} ${r.note ? JSON.stringify(r.note) : ""}` : r.error}`.slice(0, 400));
