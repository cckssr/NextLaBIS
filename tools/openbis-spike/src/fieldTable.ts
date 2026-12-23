/**
 * AP3: per entity, list every field the API returns, with its JSON type, whether it is always
 * filled, whether it needs a fetch option, and the matching field in
 * nextapp/src/lib/model/OpenBISModel.ts. Writes the tables between the markers in
 * analysis/entities.md.
 *
 *   npm run field-table
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { decodeRefs } from "./decodeRefs.js";
import { SPIKE_ROOT } from "./rpc.js";

type Dto = Record<string, unknown>;

/** API field → [model field, deviation]. A missing entry means: not in the model. */
type Mapping = Record<string, [string, string]>;

const BASE: Mapping = {
  permId: ["permId", "API: object `{permId}`; model: branded string"],
  code: ["code", ""],
  registrationDate: ["registrationDate", "API: epoch ms (number); model: `Date`"],
  modificationDate: ["modificationDate", "API: epoch ms (number); model: `Date`"],
  registrator: ["registratedBy", "name differs; API: Person DTO (needs fetch option)"],
  frozen: ["frozen", ""],
  description: ["description", ""],
};

const MAPPINGS: Record<string, Mapping> = {
  space: {
    ...BASE,
    permId: ["permId", "API: `SpacePermId`, value = code, not a timestamp permId (B1)"],
    frozenForProjects: ["frozenForProjects", ""],
    frozenForSamples: ["frozenForObjects", "name differs"],
  },
  project: {
    ...BASE,
    modifier: ["modifiedBy", "name differs; API: Person DTO"],
    leader: ["leader", "API: Person DTO; model: string"],
    frozenForExperiments: ["frozenForCollections", "name differs"],
    frozenForSamples: ["frozenForObjects", "name differs"],
  },
  collection: {
    ...BASE,
    modifier: ["modifiedBy", "name differs; API: Person DTO"],
    project: ["projectIdentifier", "API: Project DTO (needs fetch option); model: identifier string"],
    type: ["collectionType", "API: ExperimentType DTO; model: code string"],
    tags: ["tags", "API: Tag DTO[]; model: string[]"],
    frozenForSamples: ["frozenForObjects", "name differs"],
    frozenForDataSets: ["frozenForDatasets", "name differs (case)"],
    properties: ["properties (WithProperties)", "scalars come back as strings"],
  },
  object: {
    ...BASE,
    modifier: ["modifiedBy", "name differs; API: Person DTO"],
    project: ["projectIdentifier", "API: Project DTO or null; model: required string (B5)"],
    experiment: ["collectionIdentifier", "API: Experiment DTO or null; model: required string (B5)"],
    type: ["objectType", "API: SampleType DTO; model: code string"],
    container: ["container", "API: Sample DTO; model: string"],
    components: ["components", "API: Sample DTO[]; model: string[]"],
    parents: ["parentsIdentifiers", "API: Sample DTO[]; model: identifier strings (B4)"],
    children: ["childrenIdentifiers", "API: Sample DTO[]; model: identifier strings (B4)"],
    tags: ["tags", "API: Tag DTO[]; model: string[]"],
    frozenForDataSets: ["frozenForDatasets", "name differs (case)"],
    frozenForParents: ["frozenForParents", ""],
    frozenForChildren: ["frozenForChildren", ""],
    frozenForComponents: ["frozenForComponents", ""],
    properties: ["properties (WithProperties)", "scalars come back as strings"],
  },
  dataset: {
    ...BASE,
    kind: ["logicalKind", "API: PHYSICAL | CONTAINER | LINK; model: Physical | Link (B7)"],
    modifier: ["modifiedBy", "name differs; API: Person DTO"],
    accessDate: ["accessDate", "API: epoch ms; model: `Date`"],
    dataProducer: ["dataProducedBy", "name differs"],
    dataProductionDate: ["dataProductionDate", "API: epoch ms; model: `Date`"],
    dataStore: ["datastoreCode", "API: DataStore DTO; model: code string"],
    measured: ["measured", ""],
    postRegistered: ["postRegistrationProcessingDone", "name differs"],
    experiment: ["collectionIdentifier", "API: Experiment DTO"],
    sample: ["objectIdentifier", "API: Sample DTO or null; model: required string (B6)"],
    type: ["datasetType", "API: DataSetType DTO; model: code string"],
    parents: ["parentsIdentifiers", "API: DataSet DTO[]"],
    children: ["childrenIdentifiers", "API: DataSet DTO[]"],
    components: ["componets", "typo in model (B3)"],
    containers: ["containers", "API: DataSet DTO[]; model: string[]"],
    tags: ["tags", "API: Tag DTO[]; model: string[]"],
    frozenForParents: ["frozenForParents", ""],
    frozenForChildren: ["frozenForChildren", ""],
    frozenForComponents: ["frozenForComponents", ""],
    frozenForContainers: ["frozenForContainers", ""],
    properties: ["properties (WithProperties)", ""],
  },
  person: {
    permId: ["userPermId", "API: `PersonPermId` object, value = userId"],
    userId: ["userId", ""],
    registrationDate: ["registrationDate", "API: epoch ms; model: `Date`"],
    firstName: ["firstName", "API: null when unknown; model: optional (undefined)"],
    lastName: ["lastName", "API: null when unknown; model: optional"],
    email: ["email", "API: null when unknown; model: optional"],
    space: ["homeSpace", "name differs; API: Space DTO"],
  },
};

interface Source {
  entity: string;
  title: string;
  empty: string;
  full: string;
  /** Fields known from the DTO source when the instance has no data (datasets). */
  sourceFields?: string[];
}

const SOURCES: Source[] = [
  { entity: "space", title: "Space", empty: "space-search-empty.json", full: "space-search-full.json" },
  { entity: "project", title: "Project", empty: "project-search-empty.json", full: "project-search-full.json" },
  { entity: "collection", title: "Collection (Experiment)", empty: "collection-search-empty.json", full: "collection-search-full.json" },
  { entity: "object", title: "Object (Sample)", empty: "object-search-empty.json", full: "object-search-full.json" },
  {
    entity: "dataset",
    title: "Dataset (DataSet)",
    empty: "dataset-search-empty.json",
    full: "dataset-search-full.json",
    sourceFields:
      "permId code frozen frozenForChildren frozenForParents frozenForComponents frozenForContainers accessDate measured postRegistered parents children containers components physicalData linkedData tags type kind dataStore history modificationDate modifier registrationDate registrator experiment sample sampleProperties dataProducer dataProductionDate metaData properties".split(
        " ",
      ),
  },
  { entity: "person", title: "Person", empty: "person-search-empty.json", full: "person-search-full.json" },
  { entity: "roleAssignment", title: "Role assignment", empty: "roleAssignment-search-empty.json", full: "roleAssignment-search-full.json" },
  { entity: "objectType", title: "Object type (SampleType)", empty: "objectType-search-empty.json", full: "objectType-search-full.json" },
  { entity: "collectionType", title: "Collection type (ExperimentType)", empty: "collectionType-search-empty.json", full: "collectionType-search-full.json" },
  { entity: "datasetType", title: "Dataset type (DataSetType)", empty: "datasetType-search-empty.json", full: "datasetType-search-full.json" },
  { entity: "propertyType", title: "Property type", empty: "propertyType-search-empty.json", full: "propertyType-search-full.json" },
  { entity: "vocabulary", title: "Vocabulary", empty: "vocabulary-search-empty.json", full: "vocabulary-search-full.json" },
  { entity: "tag", title: "Tag", empty: "tag-search-empty.json", full: "tag-search-full.json" },
];

const SKIP = new Set(["@type", "@id", "fetchOptions"]);
const DATE_KEYS = /Date$|^validFrom$|^validTo$/;

function load(file: string): Dto[] {
  const raw = JSON.parse(readFileSync(join(SPIKE_ROOT, "captures/read", file), "utf8")).response.result;
  return (decodeRefs(raw).value as { objects: Dto[] }).objects;
}

function jsonType(key: string, values: unknown[]): string {
  const types = new Set<string>();
  for (const v of values) {
    if (v === null || v === undefined) continue;
    if (Array.isArray(v)) {
      const inner = v.find((x) => x !== null);
      types.add(inner && typeof inner === "object" && "@type" in inner ? `${String((inner as Dto)["@type"]).split(".").pop()}[]` : v.length ? `${typeof inner}[]` : "[]");
    } else if (typeof v === "object") {
      const ty = (v as Dto)["@type"];
      types.add(ty ? String(ty).split(".").pop()! : key === "properties" ? "map code → value" : "object");
    } else if (typeof v === "number" && DATE_KEYS.test(key)) types.add("number (epoch ms)");
    else types.add(typeof v);
  }
  if (types.has("[]") && types.size > 1) types.delete("[]");
  return [...types].join(" \\| ") || "null";
}

const lines: string[] = [];
for (const s of SOURCES) {
  const empty = load(s.empty);
  const full = load(s.full);
  const mapping = MAPPINGS[s.entity] ?? {};
  lines.push(`### ${s.title}`, "");
  lines.push(`Evidence: \`captures/read/${s.empty}\` (${empty.length} objects), \`captures/read/${s.full}\`.`, "");
  if (full.length === 0) {
    lines.push("The instance has no objects of this kind, so the fields come from the DTO source (`api/v3/openbis.esm.js.map`); types and presence are open.", "");
  }
  lines.push("| API field | JSON type | Always present? | Needs fetch option | OpenBISModel.ts | Deviation |", "| --- | --- | --- | --- | --- | --- |");
  const keys = full.length ? [...new Set(full.flatMap((o) => Object.keys(o)))] : (s.sourceFields ?? []);
  for (const key of keys.filter((k) => !SKIP.has(k))) {
    const fullValues = full.map((o) => o[key]);
    const emptyValues = empty.map((o) => o[key]);
    const filledEmpty = emptyValues.filter((v) => v !== null && v !== undefined).length;
    const filledFull = fullValues.filter((v) => v !== null && v !== undefined).length;
    let present: string;
    let needsFo: string;
    if (!full.length) {
      present = "open";
      needsFo = "open";
    } else {
      needsFo = filledEmpty === 0 && filledFull > 0 ? "yes" : "no";
      present = filledFull === full.length ? "yes" : filledFull === 0 ? "never filled here" : `no (${filledFull}/${full.length})`;
    }
    const [model, deviation] = mapping[key] ?? ["—", s.entity in MAPPINGS ? "not in model" : ""];
    lines.push(`| \`${key}\` | ${full.length ? jsonType(key, fullValues) : "open"} | ${present} | ${needsFo} | ${model === "—" ? "—" : `\`${model}\``} | ${deviation} |`);
  }
  const modelOnly = Object.entries(mapping).filter(([k]) => !keys.includes(k));
  for (const [k, [model, dev]] of modelOnly) lines.push(`| (\`${k}\`) | — | — | — | \`${model}\` | not returned by the API${dev ? `; ${dev}` : ""} |`);
  lines.push("");
}

const file = join(SPIKE_ROOT, "analysis/entities.md");
const START = "<!-- fields:start (generated by npm run field-table) -->";
const END = "<!-- fields:end -->";
const doc = existsSync(file) ? readFileSync(file, "utf8") : `${START}\n${END}\n`;
const out = doc.slice(0, doc.indexOf(START) + START.length) + "\n\n" + lines.join("\n") + doc.slice(doc.indexOf(END));
writeFileSync(file, out);
console.log(`wrote ${SOURCES.length} tables`);
