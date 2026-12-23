/**
 * AP7: cost of searches with ~1000 objects.
 *
 * Creates the collection /SPIKE_A/SPIKE_PROJ_A/SPIKE_BULK with 1000 objects of type
 * SPIKE_ALL_TYPES (every 10th object is the parent of the next one), measures response time and
 * JSON size per page size and fetch-option set, and deletes everything again (trash + confirm).
 * Results: captures/search/_bulk-cost.json (no per-call captures: responses are large).
 *
 *   npm run bulk-cost            # create, measure, delete
 *   npm run bulk-cost -- --keep  # keep the objects
 */
import { RpcClient, loadEnv } from "./rpc.js";

const c = new RpcClient(loadEnv());
const t = (type: string, fields: Record<string, unknown> = {}) => ({ "@type": `as.dto.${type}`, ...fields });
const PROJ_A = "/SPIKE_A/SPIKE_PROJ_A";
const BULK = `${PROJ_A}/SPIKE_BULK`;
const N = 1000;
const BATCH = 200;
const REPEAT = 3;
const keep = process.argv.includes("--keep");

const collId = t("experiment.id.ExperimentIdentifier", { identifier: BULK });
const inBulk = t("sample.search.SampleSearchCriteria", {
  operator: "AND",
  criteria: [t("experiment.search.ExperimentSearchCriteria", { criteria: [t("common.search.IdentifierSearchCriteria", { fieldName: "identifier", fieldType: "ATTRIBUTE", fieldValue: t("common.search.StringEqualToValue", { value: BULK }) })] })],
});
const sortCode = t("sample.fetchoptions.SampleSortOptions", { sortings: [t("common.fetchoptions.Sorting", { field: "CODE", order: t("common.fetchoptions.SortOrder", { asc: true }), parameters: null })] });
const person = () => t("person.fetchoptions.PersonFetchOptions");
const FETCH: Record<string, Record<string, unknown>> = {
  empty: {},
  properties: { properties: t("property.fetchoptions.PropertyFetchOptions") },
  "properties+type+registrator": { properties: t("property.fetchoptions.PropertyFetchOptions"), type: t("sample.fetchoptions.SampleTypeFetchOptions"), registrator: person() },
  "+parents+children": {
    properties: t("property.fetchoptions.PropertyFetchOptions"),
    type: t("sample.fetchoptions.SampleTypeFetchOptions"),
    registrator: person(),
    parents: t("sample.fetchoptions.SampleFetchOptions"),
    children: t("sample.fetchoptions.SampleFetchOptions"),
  },
  "+experiment+space+project+modifier+tags": {
    properties: t("property.fetchoptions.PropertyFetchOptions"),
    type: t("sample.fetchoptions.SampleTypeFetchOptions"),
    registrator: person(),
    modifier: person(),
    experiment: t("experiment.fetchoptions.ExperimentFetchOptions"),
    space: t("space.fetchoptions.SpaceFetchOptions"),
    project: t("project.fetchoptions.ProjectFetchOptions"),
    tags: t("tag.fetchoptions.TagFetchOptions"),
  },
};

const median = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];
const result: Record<string, unknown> = { objects: N };

async function measure(label: string, fn: () => Promise<unknown>): Promise<{ medianMs: number; chars: number }> {
  const times: number[] = [];
  let chars = 0;
  for (let i = 0; i < REPEAT; i++) {
    await fn();
    times.push(c.lastResponse.durationMs);
    chars = c.lastResponse.chars;
  }
  const r = { medianMs: median(times), chars };
  console.log(`${label}: ${r.medianMs} ms, ${(chars / 1024).toFixed(0)} KiB`);
  return r;
}

await c.login();
try {
  // Create -------------------------------------------------------------------------------------
  const existing = await c.call<Record<string, unknown>>("getExperiments", [[collId], t("experiment.fetchoptions.ExperimentFetchOptions")]);
  if (!Object.keys(existing).length) {
    await c.call("createExperiments", [[t("experiment.create.ExperimentCreation", { typeId: t("entitytype.id.EntityTypePermId", { permId: "COLLECTION", entityKind: "EXPERIMENT" }), code: "SPIKE_BULK", projectId: t("project.id.ProjectIdentifier", { identifier: PROJ_A }) })]]);
  }
  const have = await c.call<{ totalCount: number }>("searchSamples", [inBulk, t("sample.fetchoptions.SampleFetchOptions", { count: 0 })]);
  if (have.totalCount < N) {
    const createTimes: number[] = [];
    for (let start = have.totalCount; start < N; start += BATCH) {
      const creations = [];
      for (let i = start; i < Math.min(start + BATCH, N); i++) {
        const code = `SPIKE_BULK_${String(i).padStart(4, "0")}`;
        creations.push(
          t("sample.create.SampleCreation", {
            typeId: t("entitytype.id.EntityTypePermId", { permId: "SPIKE_ALL_TYPES", entityKind: "SAMPLE" }),
            code,
            spaceId: t("space.id.SpacePermId", { permId: "SPIKE_A" }),
            projectId: t("project.id.ProjectIdentifier", { identifier: PROJ_A }),
            experimentId: collId,
            parentIds: i % 10 === 1 ? [t("sample.id.SampleIdentifier", { identifier: `${PROJ_A}/SPIKE_BULK_${String(i - 1).padStart(4, "0")}` })] : [],
            properties: {
              SPIKE_MANDATORY: "bulk",
              SPIKE_VARCHAR: `bulk object ${i}`,
              SPIKE_INTEGER: String(i),
              SPIKE_REAL: String(i / 10),
              SPIKE_DATE: "2026-12-24",
              SPIKE_CONTROLLEDVOCABULARY: i % 2 ? "OFFICIAL_1" : "OFFICIAL_2",
              SPIKE_MULTILINE_VARCHAR: `line 1 of ${i}\nline 2`,
            },
          }),
        );
      }
      await c.call("executeOperations", [[t("sample.create.CreateSamplesOperation", { creations })], t("operation.SynchronousOperationExecutionOptions", { executeInOrder: true })]);
      createTimes.push(c.lastResponse.durationMs);
      console.log(`created ${start + creations.length}/${N} in ${c.lastResponse.durationMs} ms`);
    }
    result.createBatchMs = { batchSize: BATCH, times: createTimes };
  }

  // Measure ------------------------------------------------------------------------------------
  const searches: Record<string, unknown> = {};
  for (const count of [1, 100, 1000]) {
    for (const [name, fields] of Object.entries(FETCH)) {
      searches[`count=${count} fetch=${name}`] = await measure(`count=${count} ${name}`, () =>
        c.call("searchSamples", [inBulk, t("sample.fetchoptions.SampleFetchOptions", { ...fields, sort: sortCode, from: 0, count })]),
      );
    }
  }
  searches["count=1000 properties, sorted by PROPERTYSPIKE_VARCHAR"] = await measure("sort by property", () =>
    c.call("searchSamples", [inBulk, t("sample.fetchoptions.SampleFetchOptions", { properties: t("property.fetchoptions.PropertyFetchOptions"), sort: t("sample.fetchoptions.SampleSortOptions", { sortings: [t("common.fetchoptions.Sorting", { field: "PROPERTYSPIKE_VARCHAR", order: t("common.fetchoptions.SortOrder", { asc: true }), parameters: null })] }), from: 0, count: 100 })]),
  );
  searches["count=100 from=900 properties"] = await measure("last page", () => c.call("searchSamples", [inBulk, t("sample.fetchoptions.SampleFetchOptions", { properties: t("property.fetchoptions.PropertyFetchOptions"), sort: sortCode, from: 900, count: 100 })]));
  searches["count=100 no count limit (all) properties"] = await measure("no count (all)", () => c.call("searchSamples", [inBulk, t("sample.fetchoptions.SampleFetchOptions", { properties: t("property.fetchoptions.PropertyFetchOptions") })]));
  searches["string property contains, count=100"] = await measure("property filter", () =>
    c.call("searchSamples", [
      t("sample.search.SampleSearchCriteria", { operator: "AND", criteria: [...((inBulk as unknown as { criteria: unknown[] }).criteria), t("common.search.StringPropertySearchCriteria", { fieldName: "SPIKE_VARCHAR", fieldType: "PROPERTY", fieldValue: t("common.search.StringContainsValue", { value: "object 5" }) })] }),
      t("sample.fetchoptions.SampleFetchOptions", { properties: t("property.fetchoptions.PropertyFetchOptions"), count: 100 }),
    ]),
  );
  result.searches = searches;

  // Counters (B12 numberOfObjects) -------------------------------------------------------------
  const collections = await c.call<{ objects: { identifier: { identifier: string } }[] }>("searchExperiments", [t("experiment.search.ExperimentSearchCriteria"), t("experiment.fetchoptions.ExperimentFetchOptions")]);
  const counters: Record<string, unknown> = { collections: collections.objects.length };
  counters["count-only search for SPIKE_BULK (count=0)"] = await measure("count only", () => c.call("searchSamples", [inBulk, t("sample.fetchoptions.SampleFetchOptions", { count: 0 })]));
  const started = Date.now();
  for (const col of collections.objects) {
    await c.call("searchSamples", [
      t("sample.search.SampleSearchCriteria", { criteria: [t("experiment.search.ExperimentSearchCriteria", { criteria: [t("common.search.IdentifierSearchCriteria", { fieldName: "identifier", fieldType: "ATTRIBUTE", fieldValue: t("common.search.StringEqualToValue", { value: col.identifier.identifier }) })] })] }),
      t("sample.fetchoptions.SampleFetchOptions", { count: 0 }),
    ]);
  }
  counters[`one count-only search per collection, sequential (${collections.objects.length} calls)`] = { totalMs: Date.now() - started };
  const started2 = Date.now();
  await Promise.all(
    collections.objects.map((col) =>
      c.call("searchSamples", [
        t("sample.search.SampleSearchCriteria", { criteria: [t("experiment.search.ExperimentSearchCriteria", { criteria: [t("common.search.IdentifierSearchCriteria", { fieldName: "identifier", fieldType: "ATTRIBUTE", fieldValue: t("common.search.StringEqualToValue", { value: col.identifier.identifier }) })] })] }),
        t("sample.fetchoptions.SampleFetchOptions", { count: 0 }),
      ]),
    ),
  );
  counters[`one count-only search per collection, parallel (${collections.objects.length} calls)`] = { totalMs: Date.now() - started2 };
  counters["searchExperiments with samples (no sample fetch options), count objects client-side"] = await measure("collections+samples", () =>
    c.call("searchExperiments", [t("experiment.search.ExperimentSearchCriteria"), t("experiment.fetchoptions.ExperimentFetchOptions", { samples: t("sample.fetchoptions.SampleFetchOptions") })]),
  );
  counters["searchExperiments, samples with count=0"] = await measure("collections+samples count 0", async () => {
    const r = await c.call<{ objects: { code: string; samples: unknown[] | null }[] }>("searchExperiments", [t("experiment.search.ExperimentSearchCriteria"), t("experiment.fetchoptions.ExperimentFetchOptions", { samples: t("sample.fetchoptions.SampleFetchOptions", { count: 0 }) })]);
    counters.samplesCount0Shape = r.objects.find((o) => o.code === "SPIKE_BULK")?.samples?.length ?? null;
    return r;
  });
  result.counters = counters;
} finally {
  if (!keep) {
    const all = await c.call<{ objects: { permId: { permId: string } }[] }>("searchSamples", [inBulk, t("sample.fetchoptions.SampleFetchOptions")]);
    if (all.objects.length) {
      const started = Date.now();
      const d = await c.call<{ techId: number }>("deleteSamples", [all.objects.map((o) => t("sample.id.SamplePermId", { permId: o.permId.permId })), t("sample.delete.SampleDeletionOptions", { reason: "API spike AP7 bulk" })]);
      const trashMs = Date.now() - started;
      await c.call("confirmDeletions", [[t("deletion.id.DeletionTechId", { techId: d.techId })]]);
      result.cleanup = { deleted: all.objects.length, trashMs, confirmMs: c.lastResponse.durationMs };
    }
    const dc = await c.call<{ techId: number } | null>("deleteExperiments", [[collId], t("experiment.delete.ExperimentDeletionOptions", { reason: "API spike AP7 bulk" })]);
    if (dc) await c.call("confirmDeletions", [[t("deletion.id.DeletionTechId", { techId: dc.techId })]]);
  }
  c.writeCapture({ pkg: "search", name: "_bulk-cost" }, result);
  await c.logout();
}
console.log(JSON.stringify({ createBatchMs: result.createBatchMs, counters: result.counters, cleanup: result.cleanup }, null, 1));
