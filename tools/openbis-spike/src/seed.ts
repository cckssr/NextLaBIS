/**
 * AP2: idempotent seed of the test instance, with captures.
 *
 * Every entity has a fixed code with the prefix SPIKE_. Each step checks whether its entity exists
 * and only then creates it, so a second run creates nothing. Create calls (and their errors) are
 * captured to captures/seed/<step>.json; a run report goes to captures/seed/_report-<label>.json.
 *
 *   npm run seed -- run1
 */
import { request } from "node:https";
import { CaptureTarget, OpenBisRpcError, RpcClient, TARGET, errorText, loadEnv, readEnvVar } from "./rpc.js";

const RUN_LABEL = process.argv[2] ?? "latest";
const env = loadEnv();
const c = new RpcClient(env);

// ---------------------------------------------------------------------------------------------
// DTO helpers (JSON shape of the V3 API: every DTO carries its Java class in "@type")

const t = (type: string, fields: Record<string, unknown> = {}) => ({ "@type": `as.dto.${type}`, ...fields });
const fo = (type: string, fields: Record<string, unknown> = {}) => t(type, fields);

const spaceId = (code: string) => t("space.id.SpacePermId", { permId: code });
const projectId = (identifier: string) => t("project.id.ProjectIdentifier", { identifier });
const collectionId = (identifier: string) => t("experiment.id.ExperimentIdentifier", { identifier });
const objectId = (identifier: string) => t("sample.id.SampleIdentifier", { identifier });
const typeId = (code: string, entityKind: "SAMPLE" | "EXPERIMENT" | "DATA_SET") => t("entitytype.id.EntityTypePermId", { permId: code, entityKind });
const vocabularyId = (code: string) => t("vocabulary.id.VocabularyPermId", { permId: code });
const termId = (code: string, vocabularyCode: string) => t("vocabulary.id.VocabularyTermPermId", { code, vocabularyCode });
const propertyTypeId = (code: string) => t("property.id.PropertyTypePermId", { permId: code });
const pluginId = (name: string) => t("plugin.id.PluginPermId", { permId: name });
const personId = (userId: string) => t("person.id.PersonPermId", { permId: userId });
const dataSetId = (code: string) => t("dataset.id.DataSetPermId", { permId: code });
const dataStoreId = (code: string) => t("datastore.id.DataStorePermId", { permId: code });

// ---------------------------------------------------------------------------------------------
// Step runner

type Status = "created" | "exists" | "failed" | "skipped";
interface ReportEntry {
  step: string;
  status: Status;
  detail?: string;
}
const report: ReportEntry[] = [];

const cap = (name: string): CaptureTarget => ({ pkg: "seed", name });

/** getX returns a map keyed by id; a missing entity is just absent. */
async function getMap(method: string, ids: unknown[], fetchOptions: unknown): Promise<Record<string, Record<string, unknown>>> {
  const result = await c.call<Record<string, Record<string, unknown>>>(method, [ids, fetchOptions]);
  return result ?? {};
}

async function exists(method: string, id: unknown, fetchOptions: unknown): Promise<boolean> {
  return Object.keys(await getMap(method, [id], fetchOptions)).length > 0;
}

async function step(name: string, check: () => Promise<boolean>, create: (capture: CaptureTarget) => Promise<unknown>): Promise<boolean> {
  try {
    if (await check()) {
      report.push({ step: name, status: "exists" });
      return true;
    }
  } catch (e) {
    report.push({ step: name, status: "failed", detail: `check: ${errorText(e)}` });
    console.log(`FAILED  ${name} (check): ${errorText(e).slice(0, 300)}`);
    return false;
  }
  try {
    await create(cap(name));
    report.push({ step: name, status: "created" });
    console.log(`created ${name}`);
    return true;
  } catch (e) {
    const detail = e instanceof OpenBisRpcError ? e.rpcError.message : errorText(e);
    report.push({ step: name, status: "failed", detail });
    console.log(`FAILED  ${name}: ${detail.slice(0, 300)}`);
    return false;
  }
}

function skip(name: string, detail: string): void {
  report.push({ step: name, status: "skipped", detail });
}

// ---------------------------------------------------------------------------------------------
// AFS (not JSON-RPC: url-encoded parameters, plain-text or JSON responses)

const AFS_URL = process.env.OPENBIS_AFS_URL ?? "https://local.openbis.ch:8443/afs-server/api";

interface AfsResult {
  endpoint: string;
  httpMethod: string;
  params: Record<string, string>;
  status: number;
  body: string;
}

function afsCall(httpMethod: "GET" | "POST", params: Record<string, string>): Promise<AfsResult> {
  const query = new URLSearchParams({ ...params, sessionToken: c.sessionToken }).toString();
  const url = new URL(httpMethod === "GET" ? `${AFS_URL}?${query}` : AFS_URL);
  return new Promise((resolve, reject) => {
    // The test instance uses a self-signed certificate on local.openbis.ch only.
    const req = request(url, { method: httpMethod, rejectUnauthorized: false, headers: { "content-type": "application/octet-stream" } }, (res) => {
      let body = "";
      res.setEncoding("utf8");
      res.on("data", (d: string) => (body += d));
      res.on("end", () => resolve({ endpoint: "/afs-server/api", httpMethod, params, status: res.statusCode ?? 0, body }));
    });
    req.on("error", reject);
    if (httpMethod === "POST") req.write(query);
    req.end();
  });
}

function loadUserPass(userId: string): string | undefined {
  const key = userId === "spike_user" ? "SPIKE_USER_PASS" : "SPIKE_OBSERVER_PASS";
  return readEnvVar(key);
}

// ---------------------------------------------------------------------------------------------
// Fetch options

const SPACE_FO = fo("space.fetchoptions.SpaceFetchOptions");
const PROJECT_FO = fo("project.fetchoptions.ProjectFetchOptions");
const COLLECTION_FO = fo("experiment.fetchoptions.ExperimentFetchOptions");
const OBJECT_FO = fo("sample.fetchoptions.SampleFetchOptions");
const OBJECT_TYPE_FO = fo("sample.fetchoptions.SampleTypeFetchOptions");
const COLLECTION_TYPE_FO = fo("experiment.fetchoptions.ExperimentTypeFetchOptions");
const DATASET_TYPE_FO = fo("dataset.fetchoptions.DataSetTypeFetchOptions");
const VOCAB_FO = fo("vocabulary.fetchoptions.VocabularyFetchOptions");
const TERM_FO = fo("vocabulary.fetchoptions.VocabularyTermFetchOptions");
const PROPERTY_TYPE_FO = fo("property.fetchoptions.PropertyTypeFetchOptions");
const PLUGIN_FO = fo("plugin.fetchoptions.PluginFetchOptions");
const PERSON_FO = fo("person.fetchoptions.PersonFetchOptions", {
  roleAssignments: fo("roleassignment.fetchoptions.RoleAssignmentFetchOptions", { space: SPACE_FO }),
});
const DATASET_FO = fo("dataset.fetchoptions.DataSetFetchOptions");

/** Full object fetch, used for the read captures that feed OpenBISModel.ts. */
const OBJECT_FULL_FO = fo("sample.fetchoptions.SampleFetchOptions", {
  type: fo("sample.fetchoptions.SampleTypeFetchOptions", {
    propertyAssignments: fo("property.fetchoptions.PropertyAssignmentFetchOptions", {
      propertyType: fo("property.fetchoptions.PropertyTypeFetchOptions", { vocabulary: VOCAB_FO }),
      plugin: PLUGIN_FO,
    }),
  }),
  space: SPACE_FO,
  project: PROJECT_FO,
  experiment: COLLECTION_FO,
  properties: fo("property.fetchoptions.PropertyFetchOptions"),
  sampleProperties: OBJECT_FO,
  parents: OBJECT_FO,
  children: OBJECT_FO,
  container: OBJECT_FO,
  components: OBJECT_FO,
  dataSets: DATASET_FO,
  registrator: fo("person.fetchoptions.PersonFetchOptions"),
  modifier: fo("person.fetchoptions.PersonFetchOptions"),
  tags: fo("tag.fetchoptions.TagFetchOptions"),
  history: fo("history.fetchoptions.HistoryEntryFetchOptions"),
});

// ---------------------------------------------------------------------------------------------
// Seed definition

const SPACE_A = "SPIKE_A";
const SPACE_B = "SPIKE_B";
const PROJ_A = `/${SPACE_A}/SPIKE_PROJ_A`;
const PROJ_B = `/${SPACE_B}/SPIKE_PROJ_B`;
const COLL_A = `${PROJ_A}/SPIKE_COLL_A`;
const COLL_B = `${PROJ_B}/SPIKE_COLL_B`;
const VOCAB = "SPIKE_VOCAB";
const OBJECT_TYPE = "SPIKE_ALL_TYPES";
const SIMPLE_TYPE = "SPIKE_SIMPLE";
const DATASET_TYPE = "SPIKE_DATA";
const COLLECTION_TYPE = "COLLECTION";
const DYNAMIC_PLUGIN = "SPIKE_DYNAMIC_PLUGIN";

interface PropertyDef {
  code: string;
  dataType: string;
  multiValue?: boolean;
  vocabulary?: boolean;
  /** Assignment flags */
  mandatory?: boolean;
  unique?: boolean;
  pattern?: string;
  dynamic?: boolean;
}

const DATA_TYPES = [
  "INTEGER",
  "REAL",
  "BOOLEAN",
  "VARCHAR",
  "MULTILINE_VARCHAR",
  "HYPERLINK",
  "DATE",
  "TIMESTAMP",
  "CONTROLLEDVOCABULARY",
  "SAMPLE",
  "XML",
  "JSON",
  "ARRAY_INTEGER",
  "ARRAY_REAL",
  "ARRAY_STRING",
  "ARRAY_TIMESTAMP",
] as const;

const PROPERTIES: PropertyDef[] = [
  ...DATA_TYPES.map((dt) => ({ code: `SPIKE_${dt}`, dataType: dt, vocabulary: dt === "CONTROLLEDVOCABULARY" })),
  { code: "SPIKE_VARCHAR_MULTI", dataType: "VARCHAR", multiValue: true },
  { code: "SPIKE_CONTROLLEDVOCABULARY_MULTI", dataType: "CONTROLLEDVOCABULARY", multiValue: true, vocabulary: true },
  { code: "SPIKE_SAMPLE_MULTI", dataType: "SAMPLE", multiValue: true },
  { code: "SPIKE_PATTERN", dataType: "VARCHAR", pattern: "SP-[0-9]+" },
  { code: "SPIKE_UNIQUE", dataType: "VARCHAR", unique: true },
  { code: "SPIKE_MANDATORY", dataType: "VARCHAR", mandatory: true },
  { code: "SPIKE_DYNAMIC", dataType: "VARCHAR", dynamic: true },
];

/** One value per property of SPIKE_OBJ_ALL. */
const ALL_VALUES: Record<string, unknown> = {
  SPIKE_INTEGER: 42,
  SPIKE_REAL: 3.14,
  SPIKE_BOOLEAN: true,
  SPIKE_VARCHAR: "plain text",
  SPIKE_MULTILINE_VARCHAR: "line 1\nline 2",
  SPIKE_HYPERLINK: "https://openbis.ch",
  SPIKE_DATE: "2026-12-23",
  SPIKE_TIMESTAMP: "2026-12-23 12:34:56 +0100",
  SPIKE_CONTROLLEDVOCABULARY: "OFFICIAL_1",
  SPIKE_SAMPLE: `${PROJ_A}/SPIKE_PARENT_1`,
  SPIKE_XML: "<root><a>1</a></root>",
  SPIKE_JSON: '{"a": 1, "b": [true, null]}',
  SPIKE_ARRAY_INTEGER: [1, 2, 3],
  SPIKE_ARRAY_REAL: [1.5, 2.5],
  SPIKE_ARRAY_STRING: ["a", "b"],
  SPIKE_ARRAY_TIMESTAMP: ["2026-12-23 12:00:00 +0100", "2026-12-24 08:00:00 +0100"],
  SPIKE_VARCHAR_MULTI: ["first", "second"],
  SPIKE_CONTROLLEDVOCABULARY_MULTI: ["OFFICIAL_1", "OFFICIAL_2"],
  SPIKE_SAMPLE_MULTI: [`${PROJ_A}/SPIKE_PARENT_1`, `${PROJ_A}/SPIKE_PARENT_2`],
  SPIKE_PATTERN: "SP-123",
  SPIKE_UNIQUE: "unique-1",
  SPIKE_MANDATORY: "required value",
};

interface ObjectDef {
  code: string;
  identifier: string;
  type: string;
  space?: string;
  project?: string;
  collection?: string;
  parents?: string[];
  container?: string;
  properties?: Record<string, unknown>;
}

const OBJECTS: ObjectDef[] = [
  // Parents first: other objects reference them.
  { code: "SPIKE_PARENT_1", identifier: `${PROJ_A}/SPIKE_PARENT_1`, type: SIMPLE_TYPE, space: SPACE_A, project: PROJ_A, collection: COLL_A },
  { code: "SPIKE_PARENT_2", identifier: `${PROJ_A}/SPIKE_PARENT_2`, type: SIMPLE_TYPE, space: SPACE_A, project: PROJ_A, collection: COLL_A },
  {
    code: "SPIKE_OBJ_ALL",
    identifier: `${PROJ_A}/SPIKE_OBJ_ALL`,
    type: OBJECT_TYPE,
    space: SPACE_A,
    project: PROJ_A,
    collection: COLL_A,
    // 20.10 has no JSON/ARRAY_* data types and no multi-value properties (multiValue is ignored there,
    // see analysis/compatibility-2010.md); those values are left out so the object can be created.
    properties:
      TARGET === "20.10" ? Object.fromEntries(Object.entries(ALL_VALUES).filter(([k]) => !/^SPIKE_(JSON|ARRAY_|.*_MULTI$)/.test(k))) : ALL_VALUES,
  },
  {
    code: "SPIKE_OBJ_B",
    identifier: `${PROJ_B}/SPIKE_OBJ_B`,
    type: OBJECT_TYPE,
    space: SPACE_B,
    project: PROJ_B,
    collection: COLL_B,
    properties: { SPIKE_MANDATORY: "only the mandatory value" },
  },
  {
    code: "SPIKE_CHILD",
    identifier: `${PROJ_A}/SPIKE_CHILD`,
    type: SIMPLE_TYPE,
    space: SPACE_A,
    project: PROJ_A,
    collection: COLL_A,
    parents: [`${PROJ_A}/SPIKE_PARENT_1`, `${PROJ_A}/SPIKE_PARENT_2`],
  },
  {
    code: "SPIKE_GRANDCHILD_B",
    identifier: `${PROJ_B}/SPIKE_GRANDCHILD_B`,
    type: SIMPLE_TYPE,
    space: SPACE_B,
    project: PROJ_B,
    collection: COLL_B,
    parents: [`${PROJ_A}/SPIKE_CHILD`],
  },
  { code: "SPIKE_CONTAINER", identifier: `${PROJ_A}/SPIKE_CONTAINER`, type: SIMPLE_TYPE, space: SPACE_A, project: PROJ_A, collection: COLL_A },
  {
    code: "SPIKE_COMPONENT_1",
    identifier: `${PROJ_A}/SPIKE_CONTAINER:SPIKE_COMPONENT_1`,
    type: SIMPLE_TYPE,
    space: SPACE_A,
    project: PROJ_A,
    collection: COLL_A,
    container: `${PROJ_A}/SPIKE_CONTAINER`,
  },
  { code: "SPIKE_OBJ_NO_COLLECTION", identifier: `${PROJ_A}/SPIKE_OBJ_NO_COLLECTION`, type: SIMPLE_TYPE, space: SPACE_A, project: PROJ_A },
  { code: "SPIKE_OBJ_NO_PROJECT", identifier: `/${SPACE_A}/SPIKE_OBJ_NO_PROJECT`, type: SIMPLE_TYPE, space: SPACE_A },
  { code: "SPIKE_OBJ_SHARED", identifier: "/SPIKE_OBJ_SHARED", type: SIMPLE_TYPE },
  { code: "SPIKE_FROZEN", identifier: `${PROJ_A}/SPIKE_FROZEN`, type: SIMPLE_TYPE, space: SPACE_A, project: PROJ_A, collection: COLL_A },
];

const TRASHED: ObjectDef = { code: "SPIKE_TRASHED", identifier: `${PROJ_A}/SPIKE_TRASHED`, type: SIMPLE_TYPE, space: SPACE_A, project: PROJ_A, collection: COLL_A };
const TRASH_REASON = "SPIKE_TRASHED_OBJECT (API spike seed)";

function objectCreation(o: ObjectDef) {
  return t("sample.create.SampleCreation", {
    typeId: typeId(o.type, "SAMPLE"),
    code: o.code,
    spaceId: o.space ? spaceId(o.space) : null,
    projectId: o.project ? projectId(o.project) : null,
    experimentId: o.collection ? collectionId(o.collection) : null,
    parentIds: (o.parents ?? []).map(objectId),
    containerId: o.container ? objectId(o.container) : null,
    properties: o.properties ?? {},
  });
}

// ---------------------------------------------------------------------------------------------

await c.login();
try {
  // Spaces, projects, collections ------------------------------------------------------------
  for (const code of [SPACE_A, SPACE_B]) {
    await step(
      `space-${code}`,
      () => exists("getSpaces", spaceId(code), SPACE_FO),
      (k) => c.call("createSpaces", [[t("space.create.SpaceCreation", { code, description: "API spike seed" })]], k),
    );
  }
  for (const [space, identifier] of [
    [SPACE_A, PROJ_A],
    [SPACE_B, PROJ_B],
  ] as const) {
    await step(
      `project-${space}`,
      () => exists("getProjects", projectId(identifier), PROJECT_FO),
      (k) =>
        c.call("createProjects", [[t("project.create.ProjectCreation", { code: identifier.split("/").pop(), spaceId: spaceId(space), description: "API spike seed" })]], k),
    );
  }
  const hasCollectionType = await exists("getExperimentTypes", typeId(COLLECTION_TYPE, "EXPERIMENT"), COLLECTION_TYPE_FO);
  if (!hasCollectionType) skip("collection-type", `collection type ${COLLECTION_TYPE} not found`);
  for (const [project, identifier] of [
    [PROJ_A, COLL_A],
    [PROJ_B, COLL_B],
  ] as const) {
    await step(
      `collection-${identifier.split("/").pop()}`,
      () => exists("getExperiments", collectionId(identifier), COLLECTION_FO),
      (k) =>
        c.call(
          "createExperiments",
          [[t("experiment.create.ExperimentCreation", { code: identifier.split("/").pop(), typeId: typeId(COLLECTION_TYPE, "EXPERIMENT"), projectId: projectId(project), properties: {} })]],
          k,
        ),
    );
  }

  // Vocabulary ---------------------------------------------------------------------------------
  await step(
    "vocabulary",
    () => exists("getVocabularies", vocabularyId(VOCAB), VOCAB_FO),
    (k) =>
      c.call(
        "createVocabularies",
        [
          [
            t("vocabulary.create.VocabularyCreation", {
              code: VOCAB,
              description: "API spike vocabulary",
              chosenFromList: true,
              terms: ["OFFICIAL_1", "OFFICIAL_2"].map((code, i) =>
                t("vocabulary.create.VocabularyTermCreation", { code, label: `Official ${i + 1}`, description: null, official: true }),
              ),
            }),
          ],
        ],
        k,
      ),
  );
  await step(
    "vocabulary-term-unofficial",
    () => exists("getVocabularyTerms", termId("UNOFFICIAL_1", VOCAB), TERM_FO),
    (k) =>
      c.call(
        "createVocabularyTerms",
        [[t("vocabulary.create.VocabularyTermCreation", { vocabularyId: vocabularyId(VOCAB), code: "UNOFFICIAL_1", label: "Unofficial 1", official: false })]],
        k,
      ),
  );

  // Dynamic property plugin ---------------------------------------------------------------------
  const pluginOk = await step(
    "plugin-dynamic-property",
    () => exists("getPlugins", pluginId(DYNAMIC_PLUGIN), PLUGIN_FO),
    (k) =>
      c.call(
        "createPlugins",
        [
          [
            t("plugin.create.PluginCreation", {
              name: DYNAMIC_PLUGIN,
              description: "API spike: dynamic property returning a fixed string",
              pluginType: "DYNAMIC_PROPERTY",
              entityKind: "SAMPLE",
              available: true,
              script: "def calculate():\n    return 'computed by ' + entity.code()\n",
            }),
          ],
        ],
        k,
      ),
  );

  // Property types -------------------------------------------------------------------------------
  const createdProps: string[] = [];
  for (const p of PROPERTIES) {
    if (p.dynamic && !pluginOk) {
      skip(`property-${p.code}`, "dynamic plugin missing");
      continue;
    }
    const ok = await step(
      `property-${p.code}`,
      () => exists("getPropertyTypes", propertyTypeId(p.code), PROPERTY_TYPE_FO),
      (k) =>
        c.call(
          "createPropertyTypes",
          [
            [
              t("property.create.PropertyTypeCreation", {
                code: p.code,
                label: p.code.replace(/^SPIKE_/, "").replace(/_/g, " ").toLowerCase(),
                description: `API spike: ${p.dataType}${p.multiValue ? " (multi-value)" : ""}`,
                dataType: p.dataType,
                multiValue: p.multiValue ?? false,
                vocabularyId: p.vocabulary ? vocabularyId(VOCAB) : null,
              }),
            ],
          ],
          k,
        ),
    );
    if (ok) createdProps.push(p.code);
  }

  // Object, collection and dataset types ----------------------------------------------------------
  await step(
    "object-type-SPIKE_ALL_TYPES",
    () => exists("getSampleTypes", typeId(OBJECT_TYPE, "SAMPLE"), OBJECT_TYPE_FO),
    (k) =>
      c.call(
        "createSampleTypes",
        [
          [
            t("sample.create.SampleTypeCreation", {
              code: OBJECT_TYPE,
              description: "API spike: one property per data type",
              generatedCodePrefix: "SPIKE",
              autoGeneratedCode: false,
              showParents: true,
              showContainer: true,
              propertyAssignments: PROPERTIES.filter((p) => createdProps.includes(p.code)).map((p, i) =>
                t("property.create.PropertyAssignmentCreation", {
                  propertyTypeId: propertyTypeId(p.code),
                  section: p.mandatory || p.unique || p.pattern || p.dynamic ? "Constraints" : "Data types",
                  ordinal: i + 1,
                  mandatory: p.mandatory ?? false,
                  unique: p.unique ?? false,
                  pattern: p.pattern ?? null,
                  patternType: p.pattern ? "PATTERN" : null,
                  pluginId: p.dynamic ? pluginId(DYNAMIC_PLUGIN) : null,
                  showInEditView: !p.dynamic,
                }),
              ),
            }),
          ],
        ],
        k,
      ),
  );
  // The dynamic property is assigned separately: SPIKE_ALL_TYPES may predate the plugin (day 1 run).
  if (pluginOk && createdProps.includes("SPIKE_DYNAMIC")) {
    await step(
      "assign-SPIKE_DYNAMIC",
      async () => {
        const m = await getMap("getSampleTypes", [typeId(OBJECT_TYPE, "SAMPLE")], fo("sample.fetchoptions.SampleTypeFetchOptions", {
          propertyAssignments: fo("property.fetchoptions.PropertyAssignmentFetchOptions", { propertyType: PROPERTY_TYPE_FO }),
        }));
        const assignments = (Object.values(m)[0]?.propertyAssignments ?? []) as { propertyType?: { code?: string } }[];
        return assignments.some((a) => typeof a === "object" && a.propertyType?.code === "SPIKE_DYNAMIC");
      },
      (k) =>
        c.call(
          "updateSampleTypes",
          [
            [
              t("sample.update.SampleTypeUpdate", {
                typeId: typeId(OBJECT_TYPE, "SAMPLE"),
                propertyAssignments: t("entitytype.update.PropertyAssignmentListUpdateValue", {
                  actions: [
                    t("common.update.ListUpdateActionAdd", {
                      items: [
                        t("property.create.PropertyAssignmentCreation", {
                          propertyTypeId: propertyTypeId("SPIKE_DYNAMIC"),
                          section: "Constraints",
                          ordinal: PROPERTIES.length,
                          mandatory: false,
                          pluginId: pluginId(DYNAMIC_PLUGIN),
                          showInEditView: false,
                        }),
                      ],
                    }),
                  ],
                }),
              }),
            ],
          ],
          k,
        ),
    );
  }
  await step(
    "object-type-SPIKE_SIMPLE",
    () => exists("getSampleTypes", typeId(SIMPLE_TYPE, "SAMPLE"), OBJECT_TYPE_FO),
    (k) =>
      c.call(
        "createSampleTypes",
        [[t("sample.create.SampleTypeCreation", { code: SIMPLE_TYPE, description: "API spike: no properties", generatedCodePrefix: "SPS", showParents: true, showContainer: true, propertyAssignments: [] })]],
        k,
      ),
  );
  await step(
    "dataset-type-SPIKE_DATA",
    () => exists("getDataSetTypes", typeId(DATASET_TYPE, "DATA_SET"), DATASET_TYPE_FO),
    (k) => c.call("createDataSetTypes", [[t("dataset.create.DataSetTypeCreation", { code: DATASET_TYPE, description: "API spike dataset type", propertyAssignments: [] })]], k),
  );

  // Objects ----------------------------------------------------------------------------------------
  for (const o of OBJECTS) {
    await step(
      `object-${o.code}`,
      () => exists("getSamples", objectId(o.identifier), OBJECT_FO),
      (k) => c.call("createSamples", [[objectCreation(o)]], k),
    );
  }

  // Frozen object
  await step(
    "freeze-SPIKE_FROZEN",
    async () => {
      const m = await getMap("getSamples", [objectId(`${PROJ_A}/SPIKE_FROZEN`)], OBJECT_FO);
      const s = Object.values(m)[0];
      if (!s) throw new Error("SPIKE_FROZEN missing");
      return s.frozen === true;
    },
    (k) => c.call("updateSamples", [[t("sample.update.SampleUpdate", { sampleId: objectId(`${PROJ_A}/SPIKE_FROZEN`), freeze: true })]], k),
  );

  // Object in the trash (logical deletion, not confirmed)
  const deletions = await c.call<{ objects: { reason: string }[] }>("searchDeletions", [
    t("deletion.search.DeletionSearchCriteria"),
    fo("deletion.fetchoptions.DeletionFetchOptions", { deletedObjects: fo("deletion.fetchoptions.DeletedObjectFetchOptions") }),
  ]);
  const alreadyTrashed = deletions.objects.some((d) => d.reason === TRASH_REASON);
  await step(
    "object-SPIKE_TRASHED",
    async () => alreadyTrashed || exists("getSamples", objectId(TRASHED.identifier), OBJECT_FO),
    (k) => c.call("createSamples", [[objectCreation(TRASHED)]], k),
  );
  await step(
    "trash-SPIKE_TRASHED",
    async () => alreadyTrashed,
    (k) => c.call("deleteSamples", [[objectId(TRASHED.identifier)], t("sample.delete.SampleDeletionOptions", { reason: TRASH_REASON })], k),
  );

  // Tag on SPIKE_OBJ_ALL and SPIKE_COLL_A ------------------------------------------------------
  await step(
    "tag-SPIKE_TAG",
    () => exists("getTags", t("tag.id.TagCode", { code: "SPIKE_TAG" }), fo("tag.fetchoptions.TagFetchOptions")),
    (k) =>
      c.call(
        "createTags",
        [[t("tag.create.TagCreation", { code: "SPIKE_TAG", description: "API spike tag", sampleIds: [objectId(`${PROJ_A}/SPIKE_OBJ_ALL`)], experimentIds: [collectionId(COLL_A)] })]],
        k,
      ),
  );

  // Users and roles -------------------------------------------------------------------------------
  const users = [
    { userId: "spike_user", role: "USER", space: SPACE_A },
    { userId: "spike_observer", role: "OBSERVER", space: SPACE_A },
  ];
  for (const u of users) {
    const personOk = await step(
      `person-${u.userId}`,
      () => exists("getPersons", personId(u.userId), PERSON_FO),
      (k) => c.call("createPersons", [[t("person.create.PersonCreation", { userId: u.userId })]], k),
    );
    if (!personOk) continue;
    await step(
      `role-${u.userId}-${u.role}-${u.space}`,
      async () => {
        const m = await getMap("getPersons", [personId(u.userId)], PERSON_FO);
        const p = Object.values(m)[0] as { roleAssignments?: { role: string; space?: { code?: string } | number }[] };
        return (p.roleAssignments ?? []).some((r) => r.role === u.role && typeof r.space === "object" && r.space?.code === u.space);
      },
      (k) =>
        c.call("createRoleAssignments", [[t("roleassignment.create.RoleAssignmentCreation", { userId: personId(u.userId), role: u.role, spaceId: spaceId(u.space) })]], k),
    );
  }

  // Log in as each spike user: shows what the role allows (captures/read/as-<user>-*.json).
  for (const u of users) {
    const pass = loadUserPass(u.userId);
    if (!pass) {
      skip(`login-${u.userId}`, "no password in .env");
      continue;
    }
    const uc = new RpcClient(env);
    try {
      await uc.login({ pkg: "read", name: `as-${u.userId}-login` }, u.userId, pass);
      await uc.call("searchSpaces", [t("space.search.SpaceSearchCriteria"), SPACE_FO], { pkg: "read", name: `as-${u.userId}-searchSpaces` });
      await uc.call("getRights", [[objectId(`${PROJ_A}/SPIKE_OBJ_ALL`), spaceId(SPACE_A)], fo("rights.fetchoptions.RightsFetchOptions")], {
        pkg: "read",
        name: `as-${u.userId}-getRights`,
      });
      await uc.call("updateSamples", [[t("sample.update.SampleUpdate", { sampleId: objectId(`${PROJ_A}/SPIKE_PARENT_1`), properties: {} })]], {
        pkg: "read",
        name: `as-${u.userId}-updateSamples`,
      }).catch(() => undefined);
      await uc.logout();
    } catch (e) {
      console.log(`login ${u.userId} failed: ${errorText(e)}`);
    }
  }

  // Datasets ----------------------------------------------------------------------------------------
  // DataStore has no kind attribute; the kind is only a search criterion (default: DSS).
  type Store = { code: string; downloadUrl?: string; remoteUrl?: string };
  const searchStores = (kind: "DSS" | "AFS") =>
    c.call<{ objects: Store[] }>(
      "searchDataStores",
      [
        t("datastore.search.DataStoreSearchCriteria", { criteria: [t("datastore.search.DataStoreKindSearchCriteria", { dataStoreKinds: [kind] })] }),
        fo("datastore.fetchoptions.DataStoreFetchOptions"),
      ],
      cap(`data-stores-${kind}`),
    );
  // 20.10 has no DataStoreKindSearchCriteria (and no AFS): the kind search fails there.
  const afs = TARGET === "20.10" ? undefined : (await searchStores("AFS")).objects[0];
  if (!afs) {
    const dss = TARGET === "20.10" ? { objects: [] as Store[] } : await searchStores("DSS");
    skip("datasets", TARGET === "20.10" ? "no AFS before openBIS 7 (datasets of 20.10: npm run dataset-ownership)" : `no AFS data store; DSS stores: ${dss.objects.map((s) => s.code).join(", ")}`);
  } else {
    const datasets = [
      { code: "SPIKE_DS_OBJECT", owner: { sampleId: objectId(`${PROJ_A}/SPIKE_OBJ_ALL`) } },
      { code: "SPIKE_DS_COLLECTION", owner: { experimentId: collectionId(COLL_A) } },
    ];
    for (const d of datasets) {
      await step(
        `dataset-${d.code}`,
        () => exists("getDataSets", dataSetId(d.code), DATASET_FO),
        (k) =>
          c.call(
            "createDataSets",
            [
              [
                t("dataset.create.DataSetCreation", {
                  typeId: typeId(DATASET_TYPE, "DATA_SET"),
                  dataSetKind: "PHYSICAL",
                  dataStoreId: dataStoreId(afs.code),
                  code: d.code,
                  afsData: true,
                  properties: {},
                  ...d.owner,
                }),
              ],
            ],
            k,
          ),
      );
    }
  }

  // AFS files on an object (openBIS 7: files belong to the object, no dataset is registered) -----
  const ownerMap = await getMap("getSamples", [objectId(`${PROJ_A}/SPIKE_OBJ_ALL`)], OBJECT_FO);
  const owner = (Object.values(ownerMap)[0]?.permId as { permId: string } | undefined)?.permId;
  if (TARGET === "20.10") skip("afs", "no AFS before openBIS 7");
  else if (!owner) skip("afs", "SPIKE_OBJ_ALL missing");
  else {
    const listing = () => afsCall("GET", { method: "list", owner, source: "/", recursively: "true" });
    await step(
      "afs-create-directory",
      async () => (await listing()).body.includes("/spike-dir"),
      async (k) => {
        const res = await afsCall("POST", { method: "create", owner, source: "/spike-dir", directory: "true" });
        c.writeCapture(k, res);
        if (res.status !== 200) throw new Error(`AFS create: HTTP ${res.status} ${res.body.slice(0, 300)}`);
      },
    );
    c.writeCapture(cap("afs-list"), await listing());
    skip("afs-write-file", "AFS write uses the binary chunk protocol of afs/server-data-store-facade.js (ChunkEncoderDecoder); out of scope for day 1 (AP9)");
  }

  // Read captures for OpenBISModel.ts --------------------------------------------------------------
  const read = async (name: string, method: string, params: unknown[]) => {
    try {
      await c.call(method, params, { pkg: "read", name });
    } catch (e) {
      console.log(`read ${name} failed: ${errorText(e)}`);
    }
  };
  await read("getSamples-full", "getSamples", [
    [objectId(`${PROJ_A}/SPIKE_OBJ_ALL`), objectId(`${PROJ_A}/SPIKE_CHILD`), objectId(`${PROJ_A}/SPIKE_CONTAINER:SPIKE_COMPONENT_1`), objectId(`${PROJ_A}/SPIKE_FROZEN`)],
    OBJECT_FULL_FO,
  ]);
  await read("getSampleTypes-full", "getSampleTypes", [
    [typeId(OBJECT_TYPE, "SAMPLE")],
    fo("sample.fetchoptions.SampleTypeFetchOptions", {
      propertyAssignments: fo("property.fetchoptions.PropertyAssignmentFetchOptions", {
        propertyType: fo("property.fetchoptions.PropertyTypeFetchOptions", {
          vocabulary: fo("vocabulary.fetchoptions.VocabularyFetchOptions", { terms: TERM_FO }),
          sampleType: OBJECT_TYPE_FO,
        }),
        plugin: PLUGIN_FO,
      }),
      validationPlugin: PLUGIN_FO,
    }),
  ]);
  await read("getVocabularies-terms", "getVocabularies", [[vocabularyId(VOCAB)], fo("vocabulary.fetchoptions.VocabularyFetchOptions", { terms: TERM_FO })]);
  await read("searchDeletions", "searchDeletions", [
    t("deletion.search.DeletionSearchCriteria"),
    fo("deletion.fetchoptions.DeletionFetchOptions", { deletedObjects: fo("deletion.fetchoptions.DeletedObjectFetchOptions") }),
  ]);
  await read("getPersons-roles", "getPersons", [users.map((u) => personId(u.userId)), PERSON_FO]);
  await read("getDataSets", "getDataSets", [
    [dataSetId("SPIKE_DS_OBJECT"), dataSetId("SPIKE_DS_COLLECTION")],
    fo("dataset.fetchoptions.DataSetFetchOptions", { type: DATASET_TYPE_FO, sample: OBJECT_FO, experiment: COLLECTION_FO, physicalData: fo("dataset.fetchoptions.PhysicalDataFetchOptions"), dataStore: fo("datastore.fetchoptions.DataStoreFetchOptions") }),
  ]);
} finally {
  await c.logout();
}

c.writeCapture({ pkg: "seed", name: `_report-${RUN_LABEL}` }, report);
const count = (s: Status) => report.filter((r) => r.status === s).length;
console.log(`run ${RUN_LABEL}: created ${count("created")}, exists ${count("exists")}, failed ${count("failed")}, skipped ${count("skipped")}`);
