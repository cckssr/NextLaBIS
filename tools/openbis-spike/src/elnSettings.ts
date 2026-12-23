/**
 * AP8: ELN settings, custom widgets, rich-text file service and the master data the ELN installs.
 *
 * Writes captures/eln/settings-*.json and captures/eln/_settings-summary.json.
 *
 *   npm run eln-settings
 */
import { RpcClient, errorText, loadEnv } from "./rpc.js";

const env = loadEnv();
const c = new RpcClient(env);
const t = (type: string, fields: Record<string, unknown> = {}) => ({ "@type": `as.dto.${type}`, ...fields });
const summary: Record<string, unknown> = {};
const ELN_ORIGIN = process.env.OPENBIS_ELN_ORIGIN ?? "https://local.openbis.ch:8443";
process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0"; // self-signed certificate of the spike instance

interface Typed {
  code: string;
  permId?: { permId: string };
}

await c.login();
try {
  // 1. Settings objects (GENERAL_ELN_SETTINGS and per-space settings) --------------------------------
  const settingsTypes = await c.call<{ objects: Typed[] }>("searchSampleTypes", [
    t("sample.search.SampleTypeSearchCriteria", { criteria: [t("common.search.CodeSearchCriteria", { fieldName: "code", fieldType: "ATTRIBUTE", fieldValue: t("common.search.StringContainsValue", { value: "SETTINGS" }) })] }),
    t("sample.fetchoptions.SampleTypeFetchOptions"),
  ]);
  summary.settingsTypes = settingsTypes.objects.map((o) => o.code);
  const settings = await c.call<{ objects: { identifier: { identifier: string }; type: { code: string }; properties: Record<string, string> }[] }>(
    "searchSamples",
    [
      t("sample.search.SampleSearchCriteria", { criteria: [t("sample.search.SampleTypeSearchCriteria", { criteria: [t("common.search.CodeSearchCriteria", { fieldName: "code", fieldType: "ATTRIBUTE", fieldValue: t("common.search.StringEqualToValue", { value: "GENERAL_ELN_SETTINGS" }) })] })] }),
      t("sample.fetchoptions.SampleFetchOptions", { properties: t("property.fetchoptions.PropertyFetchOptions"), type: t("sample.fetchoptions.SampleTypeFetchOptions") }),
    ],
    { pkg: "eln", name: "settings-general-eln-settings" },
  );
  summary.settingsObjects = settings.objects.map((o) => {
    const raw = o.properties.ELN_SETTINGS;
    let keys: string[] = [];
    try {
      const parsed = JSON.parse(raw ?? "{}") as Record<string, unknown>;
      keys = Object.keys(parsed);
      summary[`settings ${o.identifier.identifier}`] = Object.fromEntries(Object.entries(parsed).map(([k, v]) => [k, Array.isArray(v) ? `array(${v.length})` : typeof v === "object" && v ? `object(${Object.keys(v).length}: ${Object.keys(v).slice(0, 12).join(",")})` : v]));
    } catch {
      keys = ["(not JSON)"];
    }
    return { identifier: o.identifier.identifier, propertyCodes: Object.keys(o.properties), elnSettingsKeys: keys };
  });

  // 2. Person webAppSettings ---------------------------------------------------------------------
  const persons = await c.call<Record<string, { webAppSettings: Record<string, { settings: Record<string, { name: string; value: string }> }> }>>(
    "getPersons",
    [[t("person.id.PersonPermId", { permId: "admin" })], t("person.fetchoptions.PersonFetchOptions", { webAppSettings: { "ELN-LIMS": t("webapp.fetchoptions.WebAppSettingsFetchOptions", { allSettings: true }), "eln-lims": t("webapp.fetchoptions.WebAppSettingsFetchOptions", { allSettings: true }) } })],
    { pkg: "eln", name: "settings-person-webAppSettings" },
  );
  const ws = Object.values(persons)[0]?.webAppSettings ?? {};
  summary.personWebAppSettings = Object.fromEntries(
    Object.entries(ws).map(([app, v]) => [app, Object.values(v.settings ?? {}).map((s) => `${s.name} (${(s.value ?? "").length} chars${s.value?.startsWith("{") || s.value?.startsWith("[") ? ", JSON" : ""})`)]),
  );

  // 3. metaData.custom_widget on property types and assignments -----------------------------------------
  const propertyTypes = await c.call<{ objects: { code: string; dataType: string; metaData: Record<string, string> | null; managedInternally: boolean }[] }>("searchPropertyTypes", [t("property.search.PropertyTypeSearchCriteria"), t("property.fetchoptions.PropertyTypeFetchOptions")], {
    pkg: "eln",
    name: "settings-property-types",
  });
  const withMeta = propertyTypes.objects.filter((p) => p.metaData && Object.keys(p.metaData).length);
  summary.propertyTypes = { total: propertyTypes.objects.length, withMetaData: withMeta.length };
  summary.propertyTypeMetaData = withMeta.map((p) => `${p.code} [${p.dataType}]: ${JSON.stringify(p.metaData)}`);
  const assignments = await c.call<{ objects: { permId: { entityTypeId: { permId: string }; propertyTypeId: { permId: string } }; metaData?: Record<string, string> | null; section?: string }[] }>(
    "searchPropertyAssignments",
    [t("property.search.PropertyAssignmentSearchCriteria"), t("property.fetchoptions.PropertyAssignmentFetchOptions")],
  );
  const assignmentMeta = assignments.objects.filter((a) => a.metaData && Object.keys(a.metaData).length);
  summary.assignmentMetaData = { total: assignments.objects.length, withMetaData: assignmentMeta.length, examples: assignmentMeta.slice(0, 15).map((a) => `${a.permId.entityTypeId.permId}.${a.permId.propertyTypeId.permId}: ${JSON.stringify(a.metaData)}`) };
  const widgetValues = new Map<string, string[]>();
  for (const p of withMeta) for (const [k, v] of Object.entries(p.metaData ?? {})) if (/widget/i.test(k)) widgetValues.set(`${k}=${v}`, [...(widgetValues.get(`${k}=${v}`) ?? []), p.code]);
  summary.customWidgets = Object.fromEntries([...widgetValues.entries()].map(([k, codes]) => [k, codes]));

  // 4. Rich-text file service (CKEditor image upload) ---------------------------------------------
  const fileService: Record<string, unknown> = {};
  for (const path of ["/openbis/openbis/file-service/eln-lims", "/openbis/file-service/eln-lims"]) {
    try {
      const res = await fetch(`${ELN_ORIGIN}${path}?type=Files&sessionID=${encodeURIComponent(c.sessionToken)}`, { method: "GET" });
      await res.arrayBuffer();
      fileService[`GET ${path}`] = { status: res.status };
    } catch (e) {
      fileService[`GET ${path}`] = { error: c.mask(errorText(e)) };
    }
  }
  // Upload a 1x1 PNG (68 bytes) the way CKEditor does (multipart field "upload").
  const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");
  try {
    const form = new FormData();
    form.append("upload", new Blob([png], { type: "image/png" }), "spike-1x1.png");
    const res = await fetch(`${ELN_ORIGIN}/openbis/openbis/file-service/eln-lims?type=Files&sessionID=${encodeURIComponent(c.sessionToken)}`, { method: "POST", body: form });
    const body = await res.text();
    fileService["POST upload 1x1 png"] = { status: res.status, body: c.mask(body.slice(0, 500)) };
    const url = (/"url"\s*:\s*"([^"]+)"/.exec(body) ?? [])[1];
    if (url) {
      const abs = url.startsWith("http") ? url : `${ELN_ORIGIN}${url.startsWith("/") ? "" : "/openbis/"}${url}`;
      const get = await fetch(`${abs}?sessionID=${encodeURIComponent(c.sessionToken)}`);
      fileService["GET uploaded file"] = { status: get.status, contentType: get.headers.get("content-type"), bytes: (await get.arrayBuffer()).byteLength, urlPattern: c.mask(url).replace(/[0-9a-f]{8,}/gi, "<id>") };
      const anon = await fetch(abs);
      fileService["GET uploaded file without session"] = { status: anon.status };
    }
  } catch (e) {
    fileService["POST upload 1x1 png"] = { error: c.mask(errorText(e)) };
  }
  summary.fileService = fileService;

  // 5. Master data installed by the ELN -----------------------------------------------------------
  const list = async (method: string, criteria: string, fo: string) => (await c.call<{ objects: Typed[] }>(method, [t(criteria), t(fo)])).objects.map((o) => o.code ?? o.permId?.permId).filter((x) => !String(x).startsWith("SPIKE"));
  const objectTypes = await list("searchSampleTypes", "sample.search.SampleTypeSearchCriteria", "sample.fetchoptions.SampleTypeFetchOptions");
  const collectionTypes = await list("searchExperimentTypes", "experiment.search.ExperimentTypeSearchCriteria", "experiment.fetchoptions.ExperimentTypeFetchOptions");
  const datasetTypes = await list("searchDataSetTypes", "dataset.search.DataSetTypeSearchCriteria", "dataset.fetchoptions.DataSetTypeFetchOptions");
  const vocabularies = await list("searchVocabularies", "vocabulary.search.VocabularySearchCriteria", "vocabulary.fetchoptions.VocabularyFetchOptions");
  const spaces = await list("searchSpaces", "space.search.SpaceSearchCriteria", "space.fetchoptions.SpaceFetchOptions");
  summary.masterData = {
    objectTypes: { count: objectTypes.length, codes: objectTypes },
    collectionTypes: { count: collectionTypes.length, codes: collectionTypes },
    datasetTypes: { count: datasetTypes.length, codes: datasetTypes },
    vocabularies: { count: vocabularies.length, codes: vocabularies },
    propertyTypes: propertyTypes.objects.filter((p) => !p.code.startsWith("SPIKE")).length,
    spaces,
  };
} finally {
  c.writeCapture({ pkg: "eln", name: "_settings-summary" }, summary);
  await c.logout();
}
console.log(c.mask(JSON.stringify(summary, null, 1)).slice(0, 12000));
