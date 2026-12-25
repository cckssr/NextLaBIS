/**
 * Timing of the V3 JSON-RPC API for the actions of a UI: open, save, create, delete, search, history.
 *
 * Every case is called once to warm up (reported as `firstMs`) and then `repeat` times. `baseline`
 * is the cheapest call (getMajorVersion): network, tunnel and JSON-RPC overhead without real work.
 * `serverMs` = median time to first byte minus the baseline's; `transferMs` = median rest.
 *
 * Creates /SPIKE_A/SPIKE_PROJ_A/SPIKE_TIMING with objects of type SPIKE_ALL_TYPES and deletes it
 * again at the end, also after an error. Result: captures/timing/api.json (no per-call captures).
 *
 *   npm run api-timing            # OPENBIS_TARGET=20.10 for the 20.10 stack
 *   npm run api-timing -- --keep  # keep the collection for eln-timing; run --clean afterwards
 *   npm run api-timing -- --clean # only delete the collection
 *   npm run api-timing -- --history-only # needs a kept collection: new history object, replaces only the history results
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { CAPTURES_DIR, RpcClient, SPIKE_ROOT, TARGET, errorText, loadEnv } from "./rpc.js";

type Dto = Record<string, unknown>;
const c = new RpcClient(loadEnv());
const t = (type: string, fields: Dto = {}): Dto => ({ "@type": `as.dto.${type}`, ...fields });
const keep = process.argv.includes("--keep");
const cleanOnly = process.argv.includes("--clean");
const historyOnly = process.argv.includes("--history-only");

const PROJECT = "/SPIKE_A/SPIKE_PROJ_A";
const COLLECTION = `${PROJECT}/SPIKE_TIMING`;
const HISTORY_OBJECT = "SPIKE_TIMING_HISTORY";
const SIZES = [1000, 4000];
const HISTORY_STEPS = [10, 50, 200];
const BATCH = 200;

const collectionId = t("experiment.id.ExperimentIdentifier", { identifier: COLLECTION });
const objectId = (code: string) => t("sample.id.SampleIdentifier", { identifier: `${PROJECT}/${code}` });
const objectCode = (i: number) => `SPIKE_TIMING_${String(i).padStart(5, "0")}`;
const equals = (value: string) => t("common.search.StringEqualToValue", { value });
const inCollection = (...criteria: Dto[]) =>
  t("sample.search.SampleSearchCriteria", {
    operator: "AND",
    criteria: [t("experiment.search.ExperimentSearchCriteria", { criteria: [t("common.search.IdentifierSearchCriteria", { fieldName: "identifier", fieldType: "ATTRIBUTE", fieldValue: equals(COLLECTION) })] }), ...criteria],
  });

// Fetch options ----------------------------------------------------------------------------------
const properties = t("property.fetchoptions.PropertyFetchOptions");
const person = t("person.fetchoptions.PersonFetchOptions");
const objectFo = (fields: Dto = {}) => t("sample.fetchoptions.SampleFetchOptions", fields);
const plainType = t("sample.fetchoptions.SampleTypeFetchOptions");
const typeWithAssignments = t("sample.fetchoptions.SampleTypeFetchOptions", {
  propertyAssignments: t("property.fetchoptions.PropertyAssignmentFetchOptions", {
    propertyType: t("property.fetchoptions.PropertyTypeFetchOptions", { vocabulary: t("vocabulary.fetchoptions.VocabularyFetchOptions", { terms: t("vocabulary.fetchoptions.VocabularyTermFetchOptions") }) }),
    plugin: t("plugin.fetchoptions.PluginFetchOptions"),
  }),
});
const history = t("history.fetchoptions.HistoryEntryFetchOptions", { author: person });
const row = { properties, type: plainType, registrator: person, modifier: person };
const page = {
  ...row,
  type: typeWithAssignments,
  space: t("space.fetchoptions.SpaceFetchOptions"),
  project: t("project.fetchoptions.ProjectFetchOptions"),
  experiment: t("experiment.fetchoptions.ExperimentFetchOptions"),
  parents: objectFo({ properties, type: plainType }),
  children: objectFo({ properties, type: plainType }),
  dataSets: t("dataset.fetchoptions.DataSetFetchOptions"),
};
// 20.10 has one `history` for everything and silently ignores `propertiesHistory` and the others
const propertiesHistory = TARGET === "20.10" ? { history } : { propertiesHistory: history };
const allHistory = TARGET === "20.10" ? { history } : Object.fromEntries(["properties", "space", "project", "experiment", "parents", "children", "dataSets"].map((k) => [`${k}History`, history]));
const sortBy = (field: string) => t("sample.fetchoptions.SampleSortOptions", { sortings: [t("common.fetchoptions.Sorting", { field, order: t("common.fetchoptions.SortOrder", { asc: true }), parameters: null })] });

// Measuring --------------------------------------------------------------------------------------
interface Timing {
  firstMs: number;
  medianMs: number;
  maxMs: number;
  ttfbMs: number;
  serverMs: number;
  transferMs: number;
  kib: number;
  calls: number;
}
const results: Record<string, Timing | { error: string }> = {};
const notes: Record<string, unknown> = {};
let baselineTtfb = 0;
const quantile = (xs: number[], q: number) => [...xs].sort((a, b) => a - b)[Math.min(xs.length - 1, Math.floor(xs.length * q))];

type Sample = { total: number; ttfb: number; chars: number };
function record(label: string, samples: Sample[]): void {
  const [first, ...rest] = samples;
  const measured = rest.length ? rest : [first];
  const ttfbMs = quantile(measured.map((s) => s.ttfb), 0.5);
  const r: Timing = {
    firstMs: first.total,
    medianMs: quantile(measured.map((s) => s.total), 0.5),
    maxMs: Math.max(...measured.map((s) => s.total)),
    ttfbMs,
    serverMs: Math.max(0, ttfbMs - baselineTtfb),
    transferMs: quantile(measured.map((s) => s.total - s.ttfb), 0.5),
    kib: Math.round(first.chars / 1024),
    calls: measured.length,
  };
  results[label] = r;
  console.log(`${label}: median ${r.medianMs} ms (first ${r.firstMs}, max ${r.maxMs}, server ~${r.serverMs}, transfer ${r.transferMs}), ${r.kib} KiB`);
}
const last = (): Sample => ({ total: c.lastResponse.durationMs, ttfb: c.lastResponse.ttfbMs, chars: c.lastResponse.chars });

async function measure(label: string, fn: (i: number) => Promise<unknown>, repeat = 10): Promise<void> {
  const samples: Sample[] = [];
  try {
    for (let i = 0; i <= repeat; i++) {
      await fn(i);
      samples.push(last());
    }
    record(label, samples);
  } catch (e) {
    results[label] = { error: errorText(e).slice(0, 500) };
    console.log(`FAILED ${label}: ${errorText(e).slice(0, 300)}`);
  }
}

const creation = (code: string) =>
  t("sample.create.SampleCreation", {
    typeId: t("entitytype.id.EntityTypePermId", { permId: "SPIKE_ALL_TYPES", entityKind: "SAMPLE" }),
    code,
    spaceId: t("space.id.SpacePermId", { permId: "SPIKE_A" }),
    projectId: t("project.id.ProjectIdentifier", { identifier: PROJECT }),
    experimentId: collectionId,
    properties: { SPIKE_MANDATORY: "timing", SPIKE_VARCHAR: `object ${code}`, SPIKE_INTEGER: "42", SPIKE_REAL: "1.5", SPIKE_DATE: "2026-12-24", SPIKE_CONTROLLEDVOCABULARY: "OFFICIAL_1", SPIKE_MULTILINE_VARCHAR: "line 1\nline 2" },
  });
const update = (code: string, value: string) =>
  c.call("updateSamples", [[t("sample.update.SampleUpdate", { sampleId: objectId(code), properties: { SPIKE_VARCHAR: value, SPIKE_REAL: "2.5", SPIKE_MULTILINE_VARCHAR: `text of ${value}` } })]]);
const search = (criteria: Dto, fo: Dto) => c.call<{ objects: { permId: { permId: string } }[]; totalCount: number }>("searchSamples", [criteria, objectFo(fo)]);

async function deleteObjects(ids: Dto[]): Promise<void> {
  const d = await c.call<{ techId: number }>("deleteSamples", [ids, t("sample.delete.SampleDeletionOptions", { reason: "API spike timing" })]);
  await c.call("confirmDeletions", [[t("deletion.id.DeletionTechId", { techId: d.techId })]]);
}

async function cleanup(): Promise<void> {
  for (;;) {
    const found = await search(inCollection(), { from: 0, count: 1000 });
    if (!found.objects.length) break;
    await deleteObjects(found.objects.map((o) => t("sample.id.SamplePermId", { permId: o.permId.permId })));
    console.log(`deleted ${found.objects.length} objects`);
  }
  const existing = await c.call<Dto>("getExperiments", [[collectionId], t("experiment.fetchoptions.ExperimentFetchOptions")]);
  if (!Object.keys(existing).length) return;
  const d = await c.call<{ techId: number }>("deleteExperiments", [[collectionId], t("experiment.delete.ExperimentDeletionOptions", { reason: "API spike timing" })]);
  await c.call("confirmDeletions", [[t("deletion.id.DeletionTechId", { techId: d.techId })]]);
  console.log("deleted the collection");
}

/** Saves build up the history; three properties change per save. Returns the number of saves. */
async function measureHistory(): Promise<number> {
  let version = 0;
  for (const steps of HISTORY_STEPS) {
    const samples: Sample[] = [];
    while (version < steps) {
      await update(HISTORY_OBJECT, `version ${++version}`);
      samples.push(last());
    }
    record(`save 3 properties (versions up to ${steps})`, samples);
    await measure(`history after ${steps} saves: properties`, () => c.call("getSamples", [[objectId(HISTORY_OBJECT)], objectFo(propertiesHistory)]));
    await measure(`history after ${steps} saves: everything`, () => c.call("getSamples", [[objectId(HISTORY_OBJECT)], objectFo({ properties, type: typeWithAssignments, ...allHistory })]));
  }
  return version;
}

/** Measures the history again with a new object and replaces these results in the existing api.json. */
async function remeasureHistory(): Promise<void> {
  await deleteObjects([objectId(HISTORY_OBJECT)]);
  await c.call("createSamples", [[creation(HISTORY_OBJECT)]]);
  await measureHistory();
  const old = JSON.parse(readFileSync(join(SPIKE_ROOT, CAPTURES_DIR, "timing", "api.json"), "utf8")) as { results: typeof results; notes: typeof notes };
  for (const [label, r] of Object.entries(results)) if (label.startsWith("history after")) old.results[label] = r;
  old.notes.historyRemeasured = { at: new Date().toISOString(), baselineTtfbMs: baselineTtfb };
  c.writeCapture({ pkg: "timing", name: "api" }, old);
}

await c.login();
try {
  if (!cleanOnly) {
    if (!historyOnly) await cleanup();
    await measure("baseline: getMajorVersion", () => c.raw("getMajorVersion", []), 30);
    const base = results["baseline: getMajorVersion"];
    if ("error" in base) throw new Error(base.error);
    baselineTtfb = base.ttfbMs;
    base.serverMs = 0;
  }
  if (historyOnly) await remeasureHistory();
  else if (!cleanOnly) {

    await c.call("createExperiments", [[t("experiment.create.ExperimentCreation", { typeId: t("entitytype.id.EntityTypePermId", { permId: "COLLECTION", entityKind: "EXPERIMENT" }), code: "SPIKE_TIMING", projectId: t("project.id.ProjectIdentifier", { identifier: PROJECT }) })]]);

    // Session and master data
    await measure("login + new session", async () => {
      const other = new RpcClient(loadEnv());
      await other.login();
      c.lastResponse = other.lastResponse;
      await other.logout();
    }, 5);
    await measure("session check: getSessionInformation", () => c.call("getSessionInformation"));
    await measure("all object types with assignments and vocabularies", () => c.call("searchSampleTypes", [t("sample.search.SampleTypeSearchCriteria"), typeWithAssignments]), 5);
    await measure("navigation: spaces with projects and collections", () =>
      c.call("searchSpaces", [t("space.search.SpaceSearchCriteria"), t("space.fetchoptions.SpaceFetchOptions", { projects: t("project.fetchoptions.ProjectFetchOptions", { experiments: t("experiment.fetchoptions.ExperimentFetchOptions") }) })]), 5);

    // Create single objects
    await measure("create one object", (i) => c.call("createSamples", [[creation(i === 0 ? HISTORY_OBJECT : `SPIKE_TIMING_ONE_${i}`)]]));

    // Object page and saving
    await measure("open object: properties only", () => c.call("getSamples", [[objectId(HISTORY_OBJECT)], objectFo({ properties })]));
    await measure("open object: everything a page needs", () => c.call("getSamples", [[objectId(HISTORY_OBJECT)], objectFo(page)]));

    const version = await measureHistory();
    await measure(`open object with ${version} old versions, no history fetched`, () => c.call("getSamples", [[objectId(HISTORY_OBJECT)], objectFo(page)]));
    const saveSequence: Sample[] = [];
    for (let i = 0; i < 11; i++) {
      const parts: Sample[] = [];
      await c.call("getSamples", [[objectId(HISTORY_OBJECT)], objectFo({ properties, modifier: person })]);
      parts.push(last());
      await update(HISTORY_OBJECT, `sequence ${i}`);
      parts.push(last());
      await c.call("getSamples", [[objectId(HISTORY_OBJECT)], objectFo(page)]);
      parts.push(last());
      saveSequence.push({ total: parts.reduce((a, p) => a + p.total, 0), ttfb: parts.reduce((a, p) => a + p.ttfb, 0), chars: parts.reduce((a, p) => a + p.chars, 0) });
    }
    record("NextLaBIS save: compare, write, reload (3 calls)", saveSequence);
    const sequence = results["NextLaBIS save: compare, write, reload (3 calls)"] as Timing;
    sequence.serverMs = Math.max(0, sequence.ttfbMs - 3 * baselineTtfb);

    // Collections of growing size
    let created = 0;
    for (const size of SIZES) {
      const samples: Sample[] = [];
      while (created < size) {
        const batch = Array.from({ length: Math.min(BATCH, size - created) }, (_, k) => creation(objectCode(created + k)));
        await c.call("createSamples", [batch]);
        samples.push(last());
        created += batch.length;
      }
      record(`create ${BATCH} objects in one call (up to ${size})`, samples);
      const label = `collection of ${size}`;
      await measure(`${label}: table, 50 rows sorted by code`, () => search(inCollection(), { ...row, sort: sortBy("CODE"), from: 0, count: 50 }));
      await measure(`${label}: table, 50 rows sorted by property`, () => search(inCollection(), { ...row, sort: sortBy("PROPERTYSPIKE_VARCHAR"), from: 0, count: 50 }));
      await measure(`${label}: table, last 50 rows`, () => search(inCollection(), { ...row, sort: sortBy("CODE"), from: size - 50, count: 50 }));
      await measure(`${label}: filter by text, 50 rows`, () =>
        search(inCollection(t("common.search.StringPropertySearchCriteria", { fieldName: "SPIKE_VARCHAR", fieldType: "PROPERTY", fieldValue: t("common.search.StringContainsValue", { value: "0099" }) })), { ...row, from: 0, count: 50 }));
      await measure(`${label}: count only`, () => search(inCollection(), { count: 0 }));
      await measure(`${label}: all rows at once`, () => search(inCollection(), row), 3);
      await measure(`${label}: global search, 20 hits`, () =>
        c.call("searchGlobally", [
          t("global.search.GlobalSearchCriteria", { criteria: [t("global.search.GlobalSearchTextCriteria", { fieldValue: t("common.search.StringContainsValue", { value: "timing" }) })] }),
          t("global.fetchoptions.GlobalSearchObjectFetchOptions", { sample: objectFo(), match: t("global.fetchoptions.MatchFetchOptions"), from: 0, count: 20 }),
        ]), 5);
      await measure(`${label}: save 3 properties`, (i) => update(objectCode(1), `size ${size} ${i}`));
    }

    // Do parallel calls of one session wait for each other?
    const open = () => c.call("getSamples", [[objectId(HISTORY_OBJECT)], objectFo(page)]);
    const sequential = Date.now();
    for (let i = 0; i < 8; i++) await open();
    const sequentialMs = Date.now() - sequential;
    const parallel = Date.now();
    await Promise.all(Array.from({ length: 8 }, open));
    notes.eightObjectPages = { sequentialMs, parallelMs: Date.now() - parallel };

    // Delete one object (trash, then confirm)
    const trash: Sample[] = [];
    const confirm: Sample[] = [];
    for (let i = 1; i <= 6; i++) {
      const d = await c.call<{ techId: number }>("deleteSamples", [[objectId(`SPIKE_TIMING_ONE_${i}`)], t("sample.delete.SampleDeletionOptions", { reason: "API spike timing" })]);
      trash.push(last());
      await c.call("confirmDeletions", [[t("deletion.id.DeletionTechId", { techId: d.techId })]]);
      confirm.push(last());
    }
    record("delete one object: move to trash", trash);
    record("delete one object: delete permanently", confirm);
    c.writeCapture({ pkg: "timing", name: "api" }, { measuredAt: new Date().toISOString(), baselineTtfbMs: baselineTtfb, results, notes });
    console.log(JSON.stringify(notes));
  }
} finally {
  if (!keep && !historyOnly) await cleanup();
  await c.logout();
}
