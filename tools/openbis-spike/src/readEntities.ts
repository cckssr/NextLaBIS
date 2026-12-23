/**
 * AP3: read every entity kind with get… and search…, once with empty and once with full fetch
 * options. Captures go to captures/read/<entity>-<get|search>-<empty|full>.json.
 *
 *   npm run read-entities
 */
import { RpcClient, errorText, loadEnv } from "./rpc.js";

const c = new RpcClient(loadEnv());

const t = (type: string, fields: Record<string, unknown> = {}) => ({ "@type": `as.dto.${type}`, ...fields });

// Fetch options ---------------------------------------------------------------------------------

const PERSON = t("person.fetchoptions.PersonFetchOptions");
const SPACE = t("space.fetchoptions.SpaceFetchOptions");
const PROJECT = t("project.fetchoptions.ProjectFetchOptions");
const COLLECTION = t("experiment.fetchoptions.ExperimentFetchOptions");
const OBJECT = t("sample.fetchoptions.SampleFetchOptions");
const DATASET = t("dataset.fetchoptions.DataSetFetchOptions");
const TAG = t("tag.fetchoptions.TagFetchOptions");
const PROPS = t("property.fetchoptions.PropertyFetchOptions");
const ATTACHMENT = t("attachment.fetchoptions.AttachmentFetchOptions");
const HISTORY = t("history.fetchoptions.HistoryEntryFetchOptions", { author: PERSON });
const VOCAB_TERMS = t("vocabulary.fetchoptions.VocabularyFetchOptions", { terms: t("vocabulary.fetchoptions.VocabularyTermFetchOptions") });
const PLUGIN = t("plugin.fetchoptions.PluginFetchOptions");
const ASSIGNMENTS = t("property.fetchoptions.PropertyAssignmentFetchOptions", {
  propertyType: t("property.fetchoptions.PropertyTypeFetchOptions", { vocabulary: VOCAB_TERMS }),
  plugin: PLUGIN,
  registrator: PERSON,
});
const typeFull = (kind: "sample" | "experiment" | "dataset", cls: string) =>
  t(`${kind}.fetchoptions.${cls}`, { propertyAssignments: ASSIGNMENTS, validationPlugin: PLUGIN });

const FULL = {
  space: t("space.fetchoptions.SpaceFetchOptions", { registrator: PERSON, projects: PROJECT, samples: OBJECT }),
  project: t("project.fetchoptions.ProjectFetchOptions", {
    space: SPACE,
    registrator: PERSON,
    modifier: PERSON,
    leader: PERSON,
    experiments: COLLECTION,
    samples: OBJECT,
    attachments: ATTACHMENT,
    history: HISTORY,
  }),
  collection: t("experiment.fetchoptions.ExperimentFetchOptions", {
    type: t("experiment.fetchoptions.ExperimentTypeFetchOptions"),
    project: t("project.fetchoptions.ProjectFetchOptions", { space: SPACE }),
    properties: PROPS,
    sampleProperties: OBJECT,
    registrator: PERSON,
    modifier: PERSON,
    tags: TAG,
    attachments: ATTACHMENT,
    history: HISTORY,
    samples: OBJECT,
    dataSets: DATASET,
  }),
  object: t("sample.fetchoptions.SampleFetchOptions", {
    type: t("sample.fetchoptions.SampleTypeFetchOptions"),
    space: SPACE,
    project: PROJECT,
    experiment: COLLECTION,
    properties: PROPS,
    sampleProperties: OBJECT,
    parents: OBJECT,
    children: OBJECT,
    container: OBJECT,
    components: OBJECT,
    dataSets: DATASET,
    registrator: PERSON,
    modifier: PERSON,
    tags: TAG,
    attachments: ATTACHMENT,
    history: HISTORY,
  }),
  dataset: t("dataset.fetchoptions.DataSetFetchOptions", {
    type: t("dataset.fetchoptions.DataSetTypeFetchOptions"),
    experiment: COLLECTION,
    sample: OBJECT,
    properties: PROPS,
    sampleProperties: OBJECT,
    parents: DATASET,
    children: DATASET,
    components: DATASET,
    containers: DATASET,
    physicalData: t("dataset.fetchoptions.PhysicalDataFetchOptions"),
    linkedData: t("dataset.fetchoptions.LinkedDataFetchOptions"),
    dataStore: t("datastore.fetchoptions.DataStoreFetchOptions"),
    registrator: PERSON,
    modifier: PERSON,
    tags: TAG,
    history: HISTORY,
  }),
  person: t("person.fetchoptions.PersonFetchOptions", {
    space: SPACE,
    registrator: PERSON,
    roleAssignments: t("roleassignment.fetchoptions.RoleAssignmentFetchOptions", { space: SPACE, project: PROJECT }),
    // Map webAppId → fetch options; "eln-lims" is the id the ELN uses for its settings.
    webAppSettings: { "eln-lims": t("webapp.fetchoptions.WebAppSettingsFetchOptions", { allSettings: true }) },
  }),
  roleAssignment: t("roleassignment.fetchoptions.RoleAssignmentFetchOptions", {
    user: PERSON,
    authorizationGroup: t("authorizationgroup.fetchoptions.AuthorizationGroupFetchOptions"),
    space: SPACE,
    project: PROJECT,
    registrator: PERSON,
  }),
  objectType: typeFull("sample", "SampleTypeFetchOptions"),
  collectionType: typeFull("experiment", "ExperimentTypeFetchOptions"),
  datasetType: typeFull("dataset", "DataSetTypeFetchOptions"),
  propertyType: t("property.fetchoptions.PropertyTypeFetchOptions", {
    vocabulary: VOCAB_TERMS,
    sampleType: t("sample.fetchoptions.SampleTypeFetchOptions"),
    semanticAnnotations: t("semanticannotation.fetchoptions.SemanticAnnotationFetchOptions"),
    registrator: PERSON,
  }),
  vocabulary: t("vocabulary.fetchoptions.VocabularyFetchOptions", { terms: t("vocabulary.fetchoptions.VocabularyTermFetchOptions", { registrator: PERSON }), registrator: PERSON }),
  tag: t("tag.fetchoptions.TagFetchOptions", { owner: PERSON, samples: OBJECT, experiments: COLLECTION, dataSets: DATASET }),
};

// Criteria and ids --------------------------------------------------------------------------------

const codeStartsWith = (value: string) =>
  t("common.search.CodeSearchCriteria", { fieldName: "code", fieldType: "ATTRIBUTE", fieldValue: t("common.search.StringStartsWithValue", { value }) });
const criteria = (cls: string, withCode = true) => t(cls, { operator: "AND", criteria: withCode ? [codeStartsWith("SPIKE")] : [] });
const typeId = (code: string, entityKind: string) => t("entitytype.id.EntityTypePermId", { permId: code, entityKind });

interface Entity {
  name: string;
  get: string;
  search: string;
  ids: unknown[];
  criteria: unknown;
  empty: unknown;
  full: unknown;
}

const ENTITIES: Entity[] = [
  { name: "space", get: "getSpaces", search: "searchSpaces", ids: [t("space.id.SpacePermId", { permId: "SPIKE_A" })], criteria: criteria("space.search.SpaceSearchCriteria"), empty: SPACE, full: FULL.space },
  {
    name: "project",
    get: "getProjects",
    search: "searchProjects",
    ids: [t("project.id.ProjectIdentifier", { identifier: "/SPIKE_A/SPIKE_PROJ_A" })],
    criteria: criteria("project.search.ProjectSearchCriteria"),
    empty: PROJECT,
    full: FULL.project,
  },
  {
    name: "collection",
    get: "getExperiments",
    search: "searchExperiments",
    ids: [t("experiment.id.ExperimentIdentifier", { identifier: "/SPIKE_A/SPIKE_PROJ_A/SPIKE_COLL_A" })],
    criteria: criteria("experiment.search.ExperimentSearchCriteria"),
    empty: COLLECTION,
    full: FULL.collection,
  },
  {
    name: "object",
    get: "getSamples",
    search: "searchSamples",
    ids: ["SPIKE_OBJ_ALL", "SPIKE_CHILD", "SPIKE_CONTAINER", "SPIKE_FROZEN"].map((code) => t("sample.id.SampleIdentifier", { identifier: `/SPIKE_A/SPIKE_PROJ_A/${code}` })),
    criteria: criteria("sample.search.SampleSearchCriteria"),
    empty: OBJECT,
    full: FULL.object,
  },
  {
    name: "dataset",
    get: "getDataSets",
    search: "searchDataSets",
    ids: [t("dataset.id.DataSetPermId", { permId: "SPIKE_DS_OBJECT" })],
    criteria: criteria("dataset.search.DataSetSearchCriteria", false),
    empty: DATASET,
    full: FULL.dataset,
  },
  {
    name: "person",
    get: "getPersons",
    search: "searchPersons",
    ids: ["spike_user", "spike_observer", "admin"].map((permId) => t("person.id.PersonPermId", { permId })),
    criteria: criteria("person.search.PersonSearchCriteria", false),
    empty: PERSON,
    full: FULL.person,
  },
  {
    name: "roleAssignment",
    get: "getRoleAssignments",
    search: "searchRoleAssignments",
    ids: [], // filled from the search result
    criteria: criteria("roleassignment.search.RoleAssignmentSearchCriteria", false),
    empty: t("roleassignment.fetchoptions.RoleAssignmentFetchOptions"),
    full: FULL.roleAssignment,
  },
  {
    name: "objectType",
    get: "getSampleTypes",
    search: "searchSampleTypes",
    ids: [typeId("SPIKE_ALL_TYPES", "SAMPLE")],
    criteria: criteria("sample.search.SampleTypeSearchCriteria"),
    empty: t("sample.fetchoptions.SampleTypeFetchOptions"),
    full: FULL.objectType,
  },
  {
    name: "collectionType",
    get: "getExperimentTypes",
    search: "searchExperimentTypes",
    ids: [typeId("COLLECTION", "EXPERIMENT")],
    criteria: criteria("experiment.search.ExperimentTypeSearchCriteria", false),
    empty: t("experiment.fetchoptions.ExperimentTypeFetchOptions"),
    full: FULL.collectionType,
  },
  {
    name: "datasetType",
    get: "getDataSetTypes",
    search: "searchDataSetTypes",
    ids: [typeId("SPIKE_DATA", "DATA_SET")],
    criteria: criteria("dataset.search.DataSetTypeSearchCriteria"),
    empty: t("dataset.fetchoptions.DataSetTypeFetchOptions"),
    full: FULL.datasetType,
  },
  {
    name: "propertyType",
    get: "getPropertyTypes",
    search: "searchPropertyTypes",
    ids: ["SPIKE_SAMPLE_MULTI", "SPIKE_CONTROLLEDVOCABULARY", "SPIKE_DYNAMIC"].map((permId) => t("property.id.PropertyTypePermId", { permId })),
    criteria: criteria("property.search.PropertyTypeSearchCriteria"),
    empty: t("property.fetchoptions.PropertyTypeFetchOptions"),
    full: FULL.propertyType,
  },
  {
    name: "vocabulary",
    get: "getVocabularies",
    search: "searchVocabularies",
    ids: [t("vocabulary.id.VocabularyPermId", { permId: "SPIKE_VOCAB" })],
    criteria: criteria("vocabulary.search.VocabularySearchCriteria"),
    empty: t("vocabulary.fetchoptions.VocabularyFetchOptions"),
    full: FULL.vocabulary,
  },
  {
    name: "tag",
    get: "getTags",
    search: "searchTags",
    ids: [t("tag.id.TagCode", { code: "SPIKE_TAG" })],
    criteria: criteria("tag.search.TagSearchCriteria"),
    empty: TAG,
    full: FULL.tag,
  },
];

await c.login();
const summary: string[] = [];
try {
  for (const e of ENTITIES) {
    for (const [variant, options] of [
      ["empty", e.empty],
      ["full", e.full],
    ] as const) {
      try {
        const res = await c.call<{ objects: { id?: unknown }[]; totalCount: number }>(e.search, [e.criteria, options], { pkg: "read", name: `${e.name}-search-${variant}` });
        if (e.name === "roleAssignment" && e.ids.length === 0) e.ids = res.objects.slice(0, 3).map((o) => o.id);
        summary.push(`${e.name}-search-${variant}: ${res.totalCount}`);
      } catch (err) {
        summary.push(`${e.name}-search-${variant}: ERROR ${errorText(err)}`);
      }
      try {
        const res = await c.call<Record<string, unknown>>(e.get, [e.ids, options], { pkg: "read", name: `${e.name}-get-${variant}` });
        summary.push(`${e.name}-get-${variant}: ${Object.keys(res ?? {}).length}`);
      } catch (err) {
        summary.push(`${e.name}-get-${variant}: ERROR ${errorText(err)}`);
      }
    }
  }
} finally {
  await c.logout();
}
console.log(summary.join("\n"));
