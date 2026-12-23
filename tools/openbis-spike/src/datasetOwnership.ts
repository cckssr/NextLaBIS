/**
 * B6: can a dataset belong to a collection only, to an object only, to both, or to neither?
 *
 * Creates its own fixtures (codes SPIKE_B6_*), so it runs on an empty 20.10 instance as well as on 7.1:
 * space, project, collection, two objects (one without collection, one in the collection), a dataset
 * type and an external DMS. Then it registers datasets of kind CONTAINER and LINK through the AS
 * (createDataSets) and PHYSICAL datasets through the DSS (session workspace upload +
 * createUploadedDataSet), each with a different owner, and reads everything back.
 * On 7.1 it also tries AFS with a collection permId as owner.
 *
 *   npm run dataset-ownership                       # 7.1 -> captures/b6/
 *   OPENBIS_TARGET=20.10 npm run dataset-ownership  # 20.10 -> captures-2010/b6/
 *
 * Idempotent: existing fixtures and datasets are found, not created again.
 */
import { request as httpsRequest } from "node:https";
import { request as httpRequest } from "node:http";
import { randomUUID } from "node:crypto";
import { decodeRefs } from "./decodeRefs.js";
import { CaptureTarget, DSS_PATH, DSS_URL, OpenBisRpcError, RpcClient, TARGET, errorText, loadEnv } from "./rpc.js";

const env = loadEnv();
const c = new RpcClient(env);
const t = (type: string, fields: Record<string, unknown> = {}) => ({ "@type": `as.dto.${type}`, ...fields });
const fo = t;
const cap = (name: string): CaptureTarget => ({ pkg: "b6", name });

const SPACE = "SPIKE_B6";
const PROJECT = `/${SPACE}/SPIKE_B6_PROJ`;
const COLLECTION = `${PROJECT}/SPIKE_B6_COLL`;
const OBJ_NOCOLL = `${PROJECT}/SPIKE_B6_OBJ_NOCOLL`;
const OBJ_INCOLL = `${PROJECT}/SPIKE_B6_OBJ_INCOLL`;
const OBJECT_TYPE = "SPIKE_B6_OBJECT";
const COLLECTION_TYPE = "SPIKE_B6_COLLECTION";
const DATASET_TYPE = "SPIKE_B6_DATA";
const DMS = "SPIKE_B6_DMS";

const typeId = (code: string, entityKind: "SAMPLE" | "EXPERIMENT" | "DATA_SET") => t("entitytype.id.EntityTypePermId", { permId: code, entityKind });
const collectionId = (identifier: string) => t("experiment.id.ExperimentIdentifier", { identifier });
const objectId = (identifier: string) => t("sample.id.SampleIdentifier", { identifier });
const dataSetId = (code: string) => t("dataset.id.DataSetPermId", { permId: code });

interface Result {
  case: string;
  ok: boolean;
  detail: string;
}
const results: Result[] = [];
const record = (name: string, ok: boolean, detail: string) => {
  results.push({ case: name, ok, detail });
  console.log(`${ok ? "ok    " : "FAILED"} ${name}: ${detail.slice(0, 240)}`);
};

async function count(method: string, ids: unknown[], fetchOptions: unknown): Promise<number> {
  const r = await c.call<Record<string, unknown> | null>(method, [ids, fetchOptions]);
  return Object.keys(r ?? {}).length;
}

/** Creates an entity unless getX finds it. */
async function ensure(name: string, getMethod: string, id: unknown, getFo: unknown, createMethod: string, creation: unknown): Promise<void> {
  if ((await count(getMethod, [id], getFo)) > 0) return;
  try {
    await c.call(createMethod, [[creation]], cap(`fixture-${name}`));
    console.log(`created ${name}`);
  } catch (e) {
    record(`fixture-${name}`, false, e instanceof OpenBisRpcError ? e.rpcError.message : errorText(e));
  }
}

// ---------------------------------------------------------------------------------------------
// Plain HTTP for the DSS session workspace and AFS (not JSON-RPC)

interface HttpResult {
  url: string;
  method: string;
  status: number;
  body: string;
}

function http(method: string, url: string, body?: Buffer | string, contentType = "multipart/form-data"): Promise<HttpResult> {
  const u = new URL(url);
  const req = u.protocol === "https:" ? httpsRequest : httpRequest;
  return new Promise((resolve, reject) => {
    // The 7.1 test instance uses a self-signed certificate on local.openbis.ch only.
    const r = req(u, { method, rejectUnauthorized: false, headers: { "content-type": contentType } }, (res) => {
      let text = "";
      res.setEncoding("utf8");
      res.on("data", (d: string) => (text += d));
      res.on("end", () => resolve({ url: u.pathname + u.search, method, status: res.statusCode ?? 0, body: text.slice(0, 4000) }));
    });
    r.on("error", reject);
    if (body !== undefined) r.write(body);
    r.end();
  });
}

const workspaceUpload = (filename: string, content: Buffer | null) => {
  const size = content?.length ?? 0;
  const q = new URLSearchParams({
    sessionID: c.sessionToken,
    filename,
    id: "1",
    startByte: "0",
    endByte: String(size),
    size: String(size),
    emptyFolder: content ? "false" : "true",
  });
  return http("POST", `${DSS_URL}/datastore_server/session_workspace_file_upload?${q}`, content ?? undefined);
};

// ---------------------------------------------------------------------------------------------
// Fetch options

const PERSON_FO = fo("person.fetchoptions.PersonFetchOptions");
const DATASET_FULL_FO = fo("dataset.fetchoptions.DataSetFetchOptions", {
  type: fo("dataset.fetchoptions.DataSetTypeFetchOptions"),
  sample: fo("sample.fetchoptions.SampleFetchOptions", { experiment: fo("experiment.fetchoptions.ExperimentFetchOptions") }),
  experiment: fo("experiment.fetchoptions.ExperimentFetchOptions"),
  physicalData: fo("dataset.fetchoptions.PhysicalDataFetchOptions"),
  linkedData: fo("dataset.fetchoptions.LinkedDataFetchOptions", { externalDms: fo("externaldms.fetchoptions.ExternalDmsFetchOptions") }),
  dataStore: fo("datastore.fetchoptions.DataStoreFetchOptions"),
  properties: fo("property.fetchoptions.PropertyFetchOptions"),
  parents: fo("dataset.fetchoptions.DataSetFetchOptions"),
  children: fo("dataset.fetchoptions.DataSetFetchOptions"),
  containers: fo("dataset.fetchoptions.DataSetFetchOptions"),
  components: fo("dataset.fetchoptions.DataSetFetchOptions"),
  tags: fo("tag.fetchoptions.TagFetchOptions"),
  registrator: PERSON_FO,
  modifier: PERSON_FO,
});
const DS_FO = fo("dataset.fetchoptions.DataSetFetchOptions");

type DataSet = {
  code: string;
  kind: string;
  experiment: { identifier: { identifier: string } } | null;
  sample: { identifier: { identifier: string }; experiment: { identifier: { identifier: string } } | null } | null;
};

// ---------------------------------------------------------------------------------------------

await c.login();
try {
  // Fixtures ----------------------------------------------------------------------------------
  await ensure("space", "getSpaces", t("space.id.SpacePermId", { permId: SPACE }), fo("space.fetchoptions.SpaceFetchOptions"), "createSpaces", t("space.create.SpaceCreation", { code: SPACE }));
  await ensure(
    "project",
    "getProjects",
    t("project.id.ProjectIdentifier", { identifier: PROJECT }),
    fo("project.fetchoptions.ProjectFetchOptions"),
    "createProjects",
    t("project.create.ProjectCreation", { code: "SPIKE_B6_PROJ", spaceId: t("space.id.SpacePermId", { permId: SPACE }) }),
  );
  await ensure("object-type", "getSampleTypes", typeId(OBJECT_TYPE, "SAMPLE"), fo("sample.fetchoptions.SampleTypeFetchOptions"), "createSampleTypes", t("sample.create.SampleTypeCreation", { code: OBJECT_TYPE }));
  await ensure(
    "collection-type",
    "getExperimentTypes",
    typeId(COLLECTION_TYPE, "EXPERIMENT"),
    fo("experiment.fetchoptions.ExperimentTypeFetchOptions"),
    "createExperimentTypes",
    t("experiment.create.ExperimentTypeCreation", { code: COLLECTION_TYPE }),
  );
  await ensure(
    "dataset-type",
    "getDataSetTypes",
    typeId(DATASET_TYPE, "DATA_SET"),
    fo("dataset.fetchoptions.DataSetTypeFetchOptions"),
    "createDataSetTypes",
    t("dataset.create.DataSetTypeCreation", { code: DATASET_TYPE }),
  );
  await ensure(
    "collection",
    "getExperiments",
    collectionId(COLLECTION),
    fo("experiment.fetchoptions.ExperimentFetchOptions"),
    "createExperiments",
    t("experiment.create.ExperimentCreation", { code: "SPIKE_B6_COLL", typeId: typeId(COLLECTION_TYPE, "EXPERIMENT"), projectId: t("project.id.ProjectIdentifier", { identifier: PROJECT }) }),
  );
  await ensure(
    "collection2",
    "getExperiments",
    collectionId(`${PROJECT}/SPIKE_B6_COLL2`),
    fo("experiment.fetchoptions.ExperimentFetchOptions"),
    "createExperiments",
    t("experiment.create.ExperimentCreation", { code: "SPIKE_B6_COLL2", typeId: typeId(COLLECTION_TYPE, "EXPERIMENT"), projectId: t("project.id.ProjectIdentifier", { identifier: PROJECT }) }),
  );
  const objectCreation = (code: string, inCollection: boolean) =>
    t("sample.create.SampleCreation", {
      code,
      typeId: typeId(OBJECT_TYPE, "SAMPLE"),
      spaceId: t("space.id.SpacePermId", { permId: SPACE }),
      projectId: t("project.id.ProjectIdentifier", { identifier: PROJECT }),
      ...(inCollection ? { experimentId: collectionId(COLLECTION) } : {}),
    });
  await ensure("object-nocoll", "getSamples", objectId(OBJ_NOCOLL), fo("sample.fetchoptions.SampleFetchOptions"), "createSamples", objectCreation("SPIKE_B6_OBJ_NOCOLL", false));
  await ensure("object-incoll", "getSamples", objectId(OBJ_INCOLL), fo("sample.fetchoptions.SampleFetchOptions"), "createSamples", objectCreation("SPIKE_B6_OBJ_INCOLL", true));
  await ensure(
    "external-dms",
    "getExternalDataManagementSystems",
    t("externaldms.id.ExternalDmsPermId", { permId: DMS }),
    fo("externaldms.fetchoptions.ExternalDmsFetchOptions"),
    "createExternalDataManagementSystems",
    t("externaldms.create.ExternalDmsCreation", { code: DMS, label: "Spike B6 external DMS", address: "https://example.org/${code}", addressType: "URL" }),
  );

  // Data store: the default search returns the DSS (7.1 also has an AFS store, found only by kind).
  const stores = await c.call<{ objects: { code: string; downloadUrl: string; remoteUrl: string }[] }>(
    "searchDataStores",
    [t("datastore.search.DataStoreSearchCriteria"), fo("datastore.fetchoptions.DataStoreFetchOptions")],
    cap("searchDataStores"),
  );
  const dss = stores.objects.find((s) => s.code !== "AFS");
  if (!dss) throw new Error(`no DSS among ${stores.objects.map((s) => s.code).join(", ")}`);

  // CONTAINER and LINK via AS createDataSets ------------------------------------------------
  const owners: Record<string, Record<string, unknown>> = {
    COLL: { experimentId: collectionId(COLLECTION) },
    OBJ: { sampleId: objectId(OBJ_NOCOLL) },
    OBJINCOLL: { sampleId: objectId(OBJ_INCOLL) },
    BOTH: { sampleId: objectId(OBJ_INCOLL), experimentId: collectionId(COLLECTION) },
    NONE: {},
    // Object in SPIKE_B6_COLL, explicit experimentId of another collection.
    MISMATCH: { sampleId: objectId(OBJ_INCOLL), experimentId: collectionId(`${PROJECT}/SPIKE_B6_COLL2`) },
  };
  const created: string[] = [];
  const tryCreate = async (code: string, extra: Record<string, unknown>) => {
    if ((await count("getDataSets", [dataSetId(code)], DS_FO)) > 0) {
      created.push(code);
      record(code, true, "exists");
      return;
    }
    try {
      await c.call("createDataSets", [[t("dataset.create.DataSetCreation", { typeId: typeId(DATASET_TYPE, "DATA_SET"), dataStoreId: t("datastore.id.DataStorePermId", { permId: dss.code }), code, properties: {}, ...extra })]], cap(`create-${code}`));
      created.push(code);
      record(code, true, "created");
    } catch (e) {
      record(code, false, e instanceof OpenBisRpcError ? e.rpcError.message : errorText(e));
    }
  };
  for (const [suffix, owner] of Object.entries(owners)) await tryCreate(`SPIKE_B6_CONT_${suffix}`, { dataSetKind: "CONTAINER", ...owner });
  const linkedData = t("dataset.create.LinkedDataCreation", {
    contentCopies: [t("dataset.create.ContentCopyCreation", { externalDmsId: t("externaldms.id.ExternalDmsPermId", { permId: DMS }), externalId: "spike-b6-ext" })],
  });
  for (const suffix of ["COLL", "OBJ", "NONE"]) await tryCreate(`SPIKE_B6_LINK_${suffix}`, { dataSetKind: "LINK", linkedData, ...owners[suffix] });

  // PHYSICAL via DSS: session workspace upload + createUploadedDataSet -----------------------
  const dssClient = new RpcClient({ ...env, url: DSS_URL }, DSS_PATH);
  dssClient.useToken(c.sessionToken);
  const ownerDataSets = async (method: string, id: unknown, f: string): Promise<DataSet[]> => {
    const r = await c.call<Record<string, { dataSets: DataSet[] }>>(method, [[id], fo(f, { dataSets: fo("dataset.fetchoptions.DataSetFetchOptions") })]);
    return Object.values(r ?? {})[0]?.dataSets ?? [];
  };
  const physical: string[] = [];
  const physicalCases: [string, Record<string, unknown>, () => Promise<DataSet[]>][] = [
    ["COLL", { experimentId: collectionId(COLLECTION) }, () => ownerDataSets("getExperiments", collectionId(COLLECTION), "experiment.fetchoptions.ExperimentFetchOptions")],
    ["OBJ", { sampleId: objectId(OBJ_NOCOLL) }, () => ownerDataSets("getSamples", objectId(OBJ_NOCOLL), "sample.fetchoptions.SampleFetchOptions")],
  ];
  for (const [suffix, owner, existing] of physicalCases) {
    const name = `PHYS_${suffix}`;
    const have = (await existing()).filter((d) => d.kind === "PHYSICAL" && (suffix === "OBJ" || d.sample === null));
    if (have.length > 0) {
      physical.push(have[0].code);
      record(name, true, `exists: ${have[0].code}`);
      continue;
    }
    try {
      const uploadId = randomUUID();
      const dir = await workspaceUpload(uploadId, null);
      const file = await workspaceUpload(`${uploadId}/spike-b6-${suffix.toLowerCase()}.txt`, Buffer.from(`NextLaBIS spike B6 ${suffix} ${TARGET}\n`));
      c.writeCapture(cap(`upload-${name}`), { dir, file });
      if (dir.status !== 200 || file.status !== 200) throw new Error(`workspace upload: HTTP ${dir.status}/${file.status} ${file.body.slice(0, 300)}`);
      const permId = await dssClient.call<{ permId: string }>(
        "createUploadedDataSet",
        [{ "@type": "dss.dto.dataset.create.UploadedDataSetCreation", typeId: typeId(DATASET_TYPE, "DATA_SET"), uploadId, properties: {}, ...owner }],
        cap(`create-${name}`),
      );
      physical.push(permId.permId);
      record(name, true, `created ${permId.permId}`);
    } catch (e) {
      record(name, false, e instanceof OpenBisRpcError ? e.rpcError.message : errorText(e));
    }
  }

  // Read back -----------------------------------------------------------------------------------
  const all = [...created, ...physical];
  const read = decodeRefs(await c.call<Record<string, DataSet>>("getDataSets", [all.map(dataSetId), DATASET_FULL_FO], cap("getDataSets-full"))).value;
  await c.call("getDataSets", [all.map(dataSetId), DS_FO], cap("getDataSets-empty"));
  const summary = Object.values(read ?? {}).map((d) => ({
    code: d.code,
    kind: d.kind,
    experiment: d.experiment?.identifier.identifier ?? null,
    sample: d.sample?.identifier.identifier ?? null,
    sampleExperiment: d.sample?.experiment?.identifier.identifier ?? null,
  }));
  await c.call("searchDataSets", [t("dataset.search.DataSetSearchCriteria", { criteria: [t("common.search.CodeSearchCriteria", { fieldValue: t("common.search.StringStartsWithValue", { value: "SPIKE_B6_" }) })] }), DS_FO], cap("searchDataSets-code-prefix")).catch((e) =>
    record("searchDataSets-code-prefix", false, errorText(e)),
  );
  await c.call(
    "searchDataSets",
    [t("dataset.search.DataSetSearchCriteria", { criteria: [t("experiment.search.ExperimentSearchCriteria", { criteria: [t("common.search.IdentifierSearchCriteria", { fieldValue: t("common.search.StringEqualToValue", { value: COLLECTION }) })] })] }), DS_FO],
    cap("searchDataSets-withExperiment"),
  ).catch((e) => record("searchDataSets-withExperiment", false, errorText(e)));
  await c.call(
    "searchDataSets",
    [t("dataset.search.DataSetSearchCriteria", { criteria: [t("sample.search.SampleSearchCriteria", { criteria: [t("common.search.IdentifierSearchCriteria", { fieldValue: t("common.search.StringEqualToValue", { value: OBJ_INCOLL }) })] })] }), DS_FO],
    cap("searchDataSets-withSample-incoll"),
  ).catch((e) => record("searchDataSets-withSample-incoll", false, errorText(e)));
  const coll = await c.call<Record<string, { dataSets: { code: string }[] }>>("getExperiments", [[collectionId(COLLECTION)], fo("experiment.fetchoptions.ExperimentFetchOptions", { dataSets: DS_FO })], cap("getExperiments-dataSets"));
  const objs = await c.call<Record<string, { identifier: { identifier: string }; dataSets: { code: string }[] }>>(
    "getSamples",
    [[objectId(OBJ_NOCOLL), objectId(OBJ_INCOLL)], fo("sample.fetchoptions.SampleFetchOptions", { dataSets: DS_FO, experiment: fo("experiment.fetchoptions.ExperimentFetchOptions") })],
    cap("getSamples-dataSets"),
  );

  // AFS: files owned by a collection (7.1 only) ---------------------------------------------
  let afs: unknown = "not applicable (no AFS before openBIS 7)";
  if (TARGET === "7.1") {
    const collPermId = Object.values(coll ?? {})[0] as unknown as { permId: { permId: string } };
    const owner = collPermId.permId.permId;
    const base = process.env.OPENBIS_AFS_URL ?? "https://local.openbis.ch:8443/afs-server/api";
    const q = (p: Record<string, string>) => new URLSearchParams({ ...p, sessionToken: c.sessionToken }).toString();
    const createDir = await http("POST", base, q({ method: "create", owner, source: "/spike-b6-dir", directory: "true" }), "application/octet-stream");
    const list = await http("GET", `${base}?${q({ method: "list", owner, source: "/", recursively: "true" })}`);
    const listSpace = await http("GET", `${base}?${q({ method: "list", owner: SPACE, source: "/", recursively: "true" })}`);
    afs = { collectionPermId: owner, createDir, list, listSpaceAsOwner: listSpace };
    c.writeCapture(cap("afs-collection-owner"), afs);
  }

  const out = {
    target: TARGET,
    dataStore: dss.code,
    results,
    dataSets: summary,
    collectionDataSets: Object.values(coll ?? {})[0]?.dataSets.map((d) => d.code) ?? [],
    objectDataSets: Object.fromEntries(Object.values(objs ?? {}).map((o) => [o.identifier.identifier, o.dataSets.map((d) => d.code)])),
  };
  c.writeCapture(cap("_summary"), out);
  console.log(JSON.stringify(out, null, 2));
} finally {
  await c.logout();
}
