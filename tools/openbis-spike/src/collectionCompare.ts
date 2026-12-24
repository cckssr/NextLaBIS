/**
 * Open point A: does the ELN's V1 aggregation service (DSS "eln-lims-api", method insertExperiment)
 * do more than V3 createExperiments?
 *
 * Creates two collections of the ELN's collection type (7.1: DEFAULT_EXPERIMENT, 20.10: COLLECTION)
 * in /SPIKE_A/SPIKE_PROJ_A with the same properties, one through the aggregation service exactly as
 * the ELN calls it and one through V3 createExperiments. The properties include a Word Processor
 * (rich text) value with a <script> tag and an unclosed tag, where the type has one. Both are read
 * with every fetch option, compared field by field, opened in the ELN (view page text and
 * screenshot) and deleted again → <captures>/collection/.
 *
 *   npm run collection-compare
 */
import { CAPTURES_DIR, RpcClient, SPIKE_ROOT, TARGET, loadEnv } from "./rpc.js";
import { ELN_URL, openEln } from "./elnSession.js";
import { join } from "node:path";
import { decodeRefs } from "./decodeRefs.js";

const PROJECT = "/SPIKE_A/SPIKE_PROJ_A";
const TYPE = TARGET === "20.10" ? "COLLECTION" : "DEFAULT_EXPERIMENT";
const NAME = TARGET === "20.10" ? "$NAME" : "NAME";
const CODES = { eln: "SPIKE_COLL_ELNSVC", v3: "SPIKE_COLL_V3" } as const;
const RICH_HTML = '<p>Rich <b>text<script>alert(1)</script></p><p>unclosed <i>tag';

const t = (type: string, fields: Record<string, unknown> = {}) => ({ "@type": `as.dto.${type}`, ...fields });
const s = await openEln();
const cap = (name: string) => ({ pkg: "collection", name });
const v1 = new RpcClient(loadEnv(), "/openbis/openbis/rmi-query-v1.json");
v1.useToken(s.client.sessionToken);

// Property types of the collection type: pick a rich text property to see whether the service cleans HTML.
const types = await s.client.call<Record<string, { propertyAssignments: { propertyType: { code: string; dataType: string; metaData?: Record<string, string> } }[] }>>(
  "getExperimentTypes",
  [[t("entitytype.id.EntityTypePermId", { permId: TYPE, entityKind: "EXPERIMENT" })], t("experiment.fetchoptions.ExperimentTypeFetchOptions", { propertyAssignments: t("property.fetchoptions.PropertyAssignmentFetchOptions", { propertyType: t("property.fetchoptions.PropertyTypeFetchOptions") }) })],
  cap("type"),
);
const assignments = Object.values(types)[0].propertyAssignments.map((a) => a.propertyType);
const rich = assignments.find((p) => p.metaData?.custom_widget === "Word Processor") ?? assignments.find((p) => p.dataType === "MULTILINE_VARCHAR");
const properties: Record<string, string> = { [NAME]: "Spike collection compare" };
if (rich) properties[rich.code] = RICH_HTML;

const identifier = (code: string) => `${PROJECT}/${code}`;
const expId = (code: string) => t("experiment.id.ExperimentIdentifier", { identifier: identifier(code) });

const person = t("person.fetchoptions.PersonFetchOptions");
const fetchAll = t("experiment.fetchoptions.ExperimentFetchOptions", {
  type: t("experiment.fetchoptions.ExperimentTypeFetchOptions"),
  project: t("project.fetchoptions.ProjectFetchOptions", { space: t("space.fetchoptions.SpaceFetchOptions") }),
  properties: t("property.fetchoptions.PropertyFetchOptions"),
  sampleProperties: t("sample.fetchoptions.SampleFetchOptions"),
  tags: t("tag.fetchoptions.TagFetchOptions"),
  registrator: person,
  modifier: person,
  attachments: t("attachment.fetchoptions.AttachmentFetchOptions"),
  samples: t("sample.fetchoptions.SampleFetchOptions"),
  dataSets: t("dataset.fetchoptions.DataSetFetchOptions"),
  history: t("history.fetchoptions.HistoryEntryFetchOptions", { author: person }),
  ...(TARGET === "7.1" ? { metaData: t("common.fetchoptions.EmptyFetchOptions") } : {}),
});

const cleanup = async () => {
  const found = await s.client.call<Record<string, { permId: { permId: string } }>>("getExperiments", [Object.values(CODES).map(expId), t("experiment.fetchoptions.ExperimentFetchOptions")]);
  const ids = Object.values(found).map((e) => t("experiment.id.ExperimentPermId", { permId: e.permId.permId }));
  if (!ids.length) return 0;
  const d = await s.client.call<{ techId: number } | null>("deleteExperiments", [ids, t("experiment.delete.ExperimentDeletionOptions", { reason: "API spike collection compare" })]);
  if (d) await s.client.call("confirmDeletions", [[t("deletion.id.DeletionTechId", { techId: d.techId })]]);
  return ids.length;
};

try {
  await cleanup(); // leftovers of an aborted run
  const sessionPersons = await s.client.call<Record<string, unknown>>("getPersons", [[t("person.id.Me")], person]);

  // 1. As the ELN does it (captures/eln/create-collection.json): V1 query API, DSS aggregation service.
  const elnResult = await v1.call("createReportFromAggregationService", ["DSS1", "eln-lims-api", { method: "insertExperiment", experimentType: TYPE, experimentIdentifier: identifier(CODES.eln), experimentProperties: properties, sessionToken: s.client.sessionToken }], cap("create-eln-service"));
  // 2. V3.
  await s.client.call("createExperiments", [[t("experiment.create.ExperimentCreation", { typeId: t("entitytype.id.EntityTypePermId", { permId: TYPE, entityKind: "EXPERIMENT" }), projectId: t("project.id.ProjectIdentifier", { identifier: PROJECT }), code: CODES.v3, properties })]], cap("create-v3"));

  // Resolve "@id" back-references: the second entity points to DTOs of the first by number.
  const got = decodeRefs(await s.client.call<Record<string, Record<string, unknown>>>("getExperiments", [[expId(CODES.eln), expId(CODES.v3)], fetchAll], cap("get-both"))).value;
  const eln = got[identifier(CODES.eln)];
  const v3 = got[identifier(CODES.v3)];

  // Field by field; fields that must differ (ids, code, dates) are compared by shape.
  const differing = ["permId", "identifier", "code", "registrationDate", "modificationDate", "fetchOptions", "@id"];
  const norm = (v: unknown): string => JSON.stringify(v, (k, x) => (k === "@id" || k === "fetchOptions" || k === "validFrom" || k === "validTo" ? undefined : x));
  const fields = [...new Set([...Object.keys(eln ?? {}), ...Object.keys(v3 ?? {})])].sort();
  const comparison = fields.map((f) => {
    const a = eln?.[f];
    const b = v3?.[f];
    if (differing.includes(f)) return { field: f, same: "n/a (unique per entity)", eln: f.endsWith("Date") ? typeof a : undefined, v3: f.endsWith("Date") ? typeof b : undefined };
    return { field: f, same: norm(a) === norm(b), ...(norm(a) === norm(b) ? {} : { eln: a, v3: b }) };
  });
  const history = (e: Record<string, unknown> | undefined) => ((e?.history as { propertyName?: string; propertyValue?: string; relationType?: string; author?: { userId: string } }[]) ?? []).map((h) => ({ property: h.propertyName ?? null, relation: h.relationType ?? null, author: h.author?.userId ?? null }));

  // The ELN view of both.
  const view: Record<string, string[]> = {};
  for (const [k, code] of Object.entries(CODES)) {
    await s.page.goto(`${ELN_URL}?menuUniqueId=null&viewName=showViewExperimentPageFromIdentifier&viewData=${identifier(code)}`, { waitUntil: "networkidle", timeout: 90000 });
    await s.page.locator("[id^=edit-btn]").first().waitFor({ timeout: 90000 }).catch(() => undefined);
    await s.page.waitForTimeout(3000);
    await s.page.screenshot({ path: join(SPIKE_ROOT, CAPTURES_DIR, "collection", `eln-view-${k}.png`) });
    const main = s.page.locator("#mainContainer, main, body").first();
    view[k] = (await main.innerText()).split("\n").map((l) => l.trim()).filter(Boolean).map((l) => l.replaceAll(code, "<CODE>"));
  }
  const viewDiff = { onlyEln: view.eln.filter((l) => !view.v3.includes(l)), onlyV3: view.v3.filter((l) => !view.eln.includes(l)) };

  const summary = {
    target: TARGET,
    type: TYPE,
    sentProperties: properties,
    richTextProperty: rich?.code ?? null,
    elnServiceResult: elnResult,
    storedProperties: { eln: eln?.properties, v3: v3?.properties },
    history: { eln: history(eln), v3: history(v3) },
    comparison,
    differences: comparison.filter((c) => c.same === false).map((c) => c.field),
    elnViewDiff: viewDiff,
    sessionPerson: Object.values(sessionPersons)[0],
  };
  s.client.writeCapture(cap("_summary"), summary);
  console.log(`differences: ${summary.differences.join(", ") || "none"}; view diff: ${JSON.stringify(viewDiff)}`);
  console.log(`stored: ${JSON.stringify(summary.storedProperties)}`);
} finally {
  console.log(`deleted: ${await cleanup()}`);
  await s.browser.close();
  await s.client.logout();
}
