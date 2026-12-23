/**
 * AP1: API inventory.
 *
 * Reads the JS facades the openBIS 7.1.0 instance serves (downloaded to api/v3/) and the npm package
 * @openbis/openbis.esm@6.6.0, extracts the JSON-RPC method names per server (AS, DSS, AFS) and the
 * exported DTO classes, and writes inventory.md plus inventory.json.
 *
 * Source of truth for the wire methods: the `method:"…"` literals in openbis.esm.js. The bundle has
 * four regions in a fixed order: the AFS server facade (direct calls to /afs-server), the DSS facade,
 * the AS facade's AFS wrappers (same AFS methods, routed through AS transactions) and the AS facade.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { SPIKE_ROOT } from "./rpc.js";

type Server = "AS" | "DSS" | "AFS";

interface Bundle {
  label: string;
  methods: Record<Server, string[]>;
  afsViaAs: string[];
  dtos: string[];
  dataTypes: string[];
}

const HTTP_VERBS = new Set(["POST", "GET"]);

function parseBundle(label: string, file: string): Bundle {
  const src = readFileSync(file, "utf8");
  const hits = [...src.matchAll(/method:"([a-zA-Z]+)"/g)].map((m) => ({ at: m.index ?? 0, name: m[1] }));
  const firstAfter = (name: string, from: number): number => {
    const hit = hits.find((h) => h.name === name && h.at > from);
    if (!hit) throw new Error(`${label}: anchor ${name} not found after ${from}`);
    return hit.at;
  };
  // Anchors (see file comment). executeOperation is the AS transaction coordinator call.
  const coordinator = firstAfter("executeOperation", 0);
  const dssStart = firstAfter("searchFiles", coordinator);
  const afsWrapStart = firstAfter("list", dssStart);
  const asStart = firstAfter("login", afsWrapStart);
  const pick = (from: number, to: number): string[] =>
    [...new Set(hits.filter((h) => h.at >= from && h.at < to && !HTTP_VERBS.has(h.name)).map((h) => h.name))].sort();

  // The bundle's default export maps every class twice: `Name:…` and `<package_path>_Name:…`.
  const exportStart = src.search(/[{,]as_dto_[A-Za-z0-9_]+:/);
  if (exportStart < 0) throw new Error(`${label}: export map not found`);
  const dtos = [...new Set([...src.slice(exportStart).matchAll(/[{,]((?:as|dss|afs|imaging|util)_[A-Za-z0-9_]+):/g)].map((m) => m[1]))]
    .map((p) => p.replace(/_/g, "/"))
    .sort();

  const dataTypeMatch = /\["INTEGER","VARCHAR",[^\]]*\]/.exec(src);
  if (!dataTypeMatch) throw new Error(`${label}: DataType enum not found`);
  const dataTypes = JSON.parse(dataTypeMatch[0]) as string[];

  return {
    label,
    dataTypes,
    methods: {
      AFS: pick(0, coordinator),
      DSS: pick(dssStart, afsWrapStart),
      AS: [...new Set([...pick(asStart, Number.MAX_SAFE_INTEGER), "executeOperation"])].sort(),
    },
    afsViaAs: pick(afsWrapStart, asStart),
    dtos,
  };
}

// ---------------------------------------------------------------------------------------------
// Classification

/** Legacy API entity names → current openBIS terms (docs/glossary.md). */
const ENTITY_LABEL: Record<string, string> = {
  Spaces: "Space",
  Projects: "Project",
  Experiments: "Collection",
  Samples: "Object",
  DataSets: "Dataset",
  ExperimentTypes: "Collection type",
  SampleTypes: "Object type",
  DataSetTypes: "Dataset type",
  TypeGroups: "Type group",
  PropertyTypes: "Property type",
  PropertyAssignments: "Property assignment",
  Vocabularies: "Vocabulary",
  VocabularyTerms: "Vocabulary term",
  Persons: "Person",
  AuthorizationGroups: "Authorization group",
  RoleAssignments: "Role assignment",
  PersonalAccessTokens: "Personal access token",
  Tags: "Tag",
  SemanticAnnotations: "Semantic annotation",
  Plugins: "Plugin",
  Queries: "Query",
  QueryDatabases: "Query database",
  ExternalDataManagementSystems: "External DMS",
  DataStores: "Data store",
  OperationExecutions: "Operation execution",
  Deletions: "Deletion (trash)",
  Events: "Event",
  ObjectKindModifications: "Object kind modification",
  SessionInformation: "Session",
};

const CORE = new Set(["Spaces", "Projects", "Experiments", "Samples", "DataSets"]);
const TYPES = new Set(["ExperimentTypes", "SampleTypes", "DataSetTypes", "TypeGroups", "PropertyTypes", "PropertyAssignments"]);
const VOCAB = new Set(["Vocabularies", "VocabularyTerms"]);
const RIGHTS = new Set(["Persons", "AuthorizationGroups", "RoleAssignments"]);

interface Row {
  server: Server;
  method: string;
  group: string;
  epic: string;
  priority: 1 | 2 | 3;
}

const EPIC: Record<number, string> = {
  1: "1 Authentication",
  3: "3 Entity management",
  4: "4 File management",
  5: "5 Property system",
  6: "6 Type management",
  7: "7 User and access",
  8: "8 Search",
  10: "10 Import/export",
  11: "11 Trash",
  12: "12 History/audit",
  13: "13 Plugins/scripting",
  14: "14 Query system",
  21: "21 Archiving",
  22: "22 Semantic annotations",
  23: "23 Tags",
  24: "24 Async operations",
  25: "25 Server administration",
  30: "30 External data",
  36: "36 Identifiers",
  38: "38 Kind modifications",
};

function classifyAs(method: string): Omit<Row, "server" | "method"> {
  const fixed: Record<string, [string, number, 1 | 2 | 3]> = {
    login: ["session", 1, 1],
    loginAs: ["session", 1, 3],
    loginAsAnonymousUser: ["session", 1, 2],
    logout: ["session", 1, 1],
    getSessionInformation: ["session", 1, 1],
    isSessionActive: ["session", 1, 1],
    searchSessionInformation: ["session", 1, 3],
    beginTransaction: ["operations (transactions)", 24, 2],
    commitTransaction: ["operations (transactions)", 24, 2],
    rollbackTransaction: ["operations (transactions)", 24, 2],
    executeOperation: ["operations (transaction coordinator, internal)", 24, 3],
    executeOperations: ["operations", 24, 2],
    searchGlobally: ["search · global", 8, 1],
    getRights: ["rights/roles", 7, 1],
    getServerInformation: ["other · server info", 25, 2],
    getServerPublicInformation: ["other · server info", 25, 2],
    getMajorVersion: ["other · server info", 25, 2],
    getMinorVersion: ["other · server info", 25, 2],
    createCodes: ["other · code generation", 36, 1],
    createPermIdStrings: ["other · code generation", 36, 2],
    evaluatePlugin: ["services · plugins", 13, 3],
    executeQuery: ["queries", 14, 3],
    executeSql: ["queries", 14, 3],
    executeImport: ["services · import", 10, 2],
    executeExport: ["services · export", 10, 2],
    archiveDataSets: ["other · archiving", 21, 3],
    unarchiveDataSets: ["other · archiving", 21, 3],
    lockDataSets: ["other · archiving", 21, 3],
    unlockDataSets: ["other · archiving", 21, 3],
    confirmDeletions: ["delete · trash", 11, 3],
    revertDeletions: ["delete · trash", 11, 2],
    searchDeletions: ["delete · trash", 11, 2],
    searchEvents: ["other · events", 12, 2],
    searchObjectKindModifications: ["other · kind modifications", 38, 2],
    executeCustomASService: ["services", 13, 2],
    executeAggregationService: ["services", 13, 3],
    executeReportingService: ["services", 13, 3],
    executeProcessingService: ["services", 13, 3],
    executeSearchDomainService: ["services", 8, 3],
    searchCustomASServices: ["services", 13, 2],
    searchAggregationServices: ["services", 13, 3],
    searchReportingServices: ["services", 13, 3],
    searchProcessingServices: ["services", 13, 3],
    searchSearchDomainServices: ["services", 8, 3],
  };
  const f = fixed[method];
  if (f) return { group: f[0], epic: EPIC[f[1]], priority: f[2] };

  const m = /^(create|get|search|update|delete)(.+)$/.exec(method);
  if (!m) return { group: "other", epic: "", priority: 3 };
  const [, verb, entity] = m;
  const label = ENTITY_LABEL[entity] ?? entity;
  const read = verb === "get" || verb === "search";
  if (CORE.has(entity)) return { group: `${verb} · ${label}`, epic: EPIC[verb === "delete" ? 11 : 3], priority: 1 };
  if (TYPES.has(entity)) return { group: `types · ${label}`, epic: EPIC[entity.startsWith("Property") ? 5 : 6], priority: read ? 1 : 3 };
  if (VOCAB.has(entity)) return { group: `vocabularies · ${label}`, epic: EPIC[6], priority: read ? 1 : entity === "VocabularyTerms" ? 2 : 3 };
  if (RIGHTS.has(entity)) return { group: `rights/roles · ${label}`, epic: EPIC[7], priority: read ? 2 : 3 };
  if (entity === "PersonalAccessTokens") return { group: `session · ${label}`, epic: EPIC[1], priority: 2 };
  if (entity === "Tags") return { group: `${verb} · ${label}`, epic: EPIC[23], priority: 2 };
  if (entity === "SemanticAnnotations") return { group: `${verb} · ${label}`, epic: EPIC[22], priority: 3 };
  if (entity === "Plugins") return { group: `services · ${label}`, epic: EPIC[13], priority: 3 };
  if (entity === "Queries" || entity === "QueryDatabases") return { group: `queries · ${label}`, epic: EPIC[14], priority: 3 };
  if (entity === "OperationExecutions") return { group: `operations · ${label}`, epic: EPIC[24], priority: 2 };
  if (entity === "ExternalDataManagementSystems") return { group: `${verb} · ${label}`, epic: EPIC[30], priority: 3 };
  if (entity === "DataStores") return { group: `other · ${label}`, epic: EPIC[25], priority: verb === "search" ? 2 : 3 };
  return { group: `${verb} · ${label}`, epic: "", priority: 3 };
}

function classifyAfs(method: string): Omit<Row, "server" | "method"> {
  if (["login", "logout", "isSessionValid"].includes(method)) return { group: "session", epic: EPIC[1], priority: 2 };
  if (["begin", "prepare", "commit", "rollback", "recover"].includes(method))
    return { group: "files/AFS · two-phase transaction", epic: EPIC[4], priority: 3 };
  if (["list", "read", "preview"].includes(method)) return { group: "files/AFS · read", epic: EPIC[4], priority: 1 };
  if (["write", "create", "delete", "copy", "move", "truncate"].includes(method)) return { group: "files/AFS · write", epic: EPIC[4], priority: 2 };
  return { group: "files/AFS · other", epic: EPIC[4], priority: 3 };
}

function classifyDss(method: string): Omit<Row, "server" | "method"> {
  if (method === "searchFiles") return { group: "files/DSS · search", epic: EPIC[4], priority: 2 };
  if (method === "executeCustomDSSService") return { group: "services", epic: EPIC[13], priority: 3 };
  return { group: "files/DSS · dataset upload", epic: EPIC[4], priority: 2 };
}

// ---------------------------------------------------------------------------------------------

const v71 = parseBundle("7.1.0 (served by instance)", join(SPIKE_ROOT, "api/v3/openbis.esm.js"));
const v66 = parseBundle("npm @openbis/openbis.esm@6.6.0", join(SPIKE_ROOT, "node_modules/@openbis/openbis.esm/openbis.esm.js"));

const rows: Row[] = [
  ...v71.methods.AS.map((method) => ({ server: "AS" as const, method, ...classifyAs(method) })),
  ...v71.methods.DSS.map((method) => ({ server: "DSS" as const, method, ...classifyDss(method) })),
  ...v71.methods.AFS.map((method) => ({ server: "AFS" as const, method, ...classifyAfs(method) })),
];

const diff = (a: string[], b: string[]) => ({ added: b.filter((x) => !a.includes(x)), removed: a.filter((x) => !b.includes(x)) });
const servers: Server[] = ["AS", "DSS", "AFS"];
const methodDiff = Object.fromEntries(servers.map((s) => [s, diff(v66.methods[s], v71.methods[s])])) as Record<Server, ReturnType<typeof diff>>;
const afsViaAsDiff = diff(v66.afsViaAs, v71.afsViaAs);
const dtoDiff = diff(v66.dtos, v71.dtos);

/** Pairs a removed and an added DTO with the same class name in another package: a move/rename. */
const className = (p: string) => p.slice(p.lastIndexOf("/") + 1);
const moved = dtoDiff.removed
  .map((r) => ({ from: r, to: dtoDiff.added.find((a) => className(a) === className(r)) }))
  .filter((x): x is { from: string; to: string } => !!x.to);
const movedFrom = new Set(moved.map((m) => m.from));
const movedTo = new Set(moved.map((m) => m.to));
const dtoAdded = dtoDiff.added.filter((x) => !movedTo.has(x));
const dtoRemoved = dtoDiff.removed.filter((x) => !movedFrom.has(x));

const materialMethods = rows.filter((r) => /material/i.test(r.method)).map((r) => r.method);
const materialMethods66 = servers.flatMap((s) => v66.methods[s]).filter((m) => /material/i.test(m));
const materialDtos71 = v71.dtos.filter((d) => /material/i.test(d));
const materialDtos66 = v66.dtos.filter((d) => /material/i.test(d));

writeFileSync(
  join(SPIKE_ROOT, "inventory.json"),
  JSON.stringify({ rows, afsViaAs: v71.afsViaAs, diff: { methods: methodDiff, afsViaAs: afsViaAsDiff, dtoAdded, dtoRemoved, dtoMoved: moved }, dtos71: v71.dtos, dataTypes71: v71.dataTypes }, null, 2) + "\n",
);

// ---------------------------------------------------------------------------------------------
// Markdown

const md: string[] = [];
const list = (xs: string[]) => (xs.length ? xs.map((x) => `\`${x}\``).join(", ") : "none");
md.push("# openBIS 7.1.0 API inventory", "");
md.push("Generated by `npm run inventory` from the JS facades the instance serves (`api/v3/`) and from `@openbis/openbis.esm@6.6.0`. Do not edit by hand.", "");
md.push("Method names are the JSON-RPC wire names and keep the legacy API terms (`Sample` = Object, `Experiment` = Collection, `DataSet` = Dataset); the group column uses the current terms.", "");
md.push("Priority: 1 = daily lab work (spaces, projects, collections, objects, datasets, properties, search, session), 2 = later, 3 = admin.", "");

md.push("## Counts", "", "| Server | Endpoint | Methods 7.1.0 | Methods 6.6.0 | P1 | P2 | P3 |", "| --- | --- | --- | --- | --- | --- | --- |");
const endpoint: Record<Server, string> = {
  AS: "`/openbis/openbis/rmi-application-server-v3.json`",
  DSS: "`/datastore_server/rmi-data-store-server-v3.json`",
  AFS: "`/afs-server/api` (URL from `searchDataStores`, kind AFS)",
};
for (const s of servers) {
  const r = rows.filter((x) => x.server === s);
  const p = (n: number) => r.filter((x) => x.priority === n).length;
  md.push(`| ${s} | ${endpoint[s]} | ${r.length} | ${v66.methods[s].length} | ${p(1)} | ${p(2)} | ${p(3)} |`);
}
md.push("", `The AS facade also wraps ${v71.afsViaAs.length} AFS methods so they can take part in AS transactions: ${list(v71.afsViaAs)}.`, "");
md.push(`DTO classes exported by the bundle: ${v71.dtos.length} in 7.1.0, ${v66.dtos.length} in 6.6.0.`, "");

md.push("## Material", "");
md.push(`- 6.6.0 methods mentioning Material: ${list(materialMethods66)}`);
md.push(`- 7.1.0 methods mentioning Material: ${list(materialMethods)}`);
md.push(`- 6.6.0 DTOs under a material path: ${materialDtos66.length}`);
md.push(`- 7.1.0 DTOs under a material path: ${materialDtos71.length}`, "");

md.push("## Property data types (`as.dto.property.DataType`)", "");
md.push(`- 7.1.0 (${v71.dataTypes.length}): ${list(v71.dataTypes)}`);
md.push(`- Removed since 6.6.0: ${list(v66.dataTypes.filter((t) => !v71.dataTypes.includes(t)))}`);
md.push(`- Added since 6.6.0: ${list(v71.dataTypes.filter((t) => !v66.dataTypes.includes(t)))}`, "");

md.push("## Diff 6.6.0 → 7.1.0", "");
for (const s of servers) {
  md.push(`### ${s} methods`, "", `- Added: ${list(methodDiff[s].added)}`, `- Removed: ${list(methodDiff[s].removed)}`, "");
}
md.push("### AFS wrappers in the AS facade", "", `- Added: ${list(afsViaAsDiff.added)}`, `- Removed: ${list(afsViaAsDiff.removed)}`, "");
md.push("### DTO classes", "");
md.push(`Moved or renamed (same class name, new package): ${moved.length}`, "");
for (const m of moved) md.push(`- \`${m.from}\` → \`${m.to}\``);
md.push("", `Added (${dtoAdded.length}):`, "");
for (const d of dtoAdded) md.push(`- \`${d}\``);
md.push("", `Removed (${dtoRemoved.length}):`, "");
for (const d of dtoRemoved) md.push(`- \`${d}\``);
md.push("");

for (const s of servers) {
  md.push(`## ${s} methods`, "", "| Method | Group | Epic | Priority |", "| --- | --- | --- | --- |");
  for (const r of rows.filter((x) => x.server === s).sort((a, b) => a.group.localeCompare(b.group) || a.method.localeCompare(b.method))) {
    md.push(`| \`${r.method}\` | ${r.group} | ${r.epic} | ${r.priority} |`);
  }
  md.push("");
}

writeFileSync(join(SPIKE_ROOT, "inventory.md"), md.join("\n"));
console.log(
  servers.map((s) => `${s}: ${v71.methods[s].length} (6.6.0: ${v66.methods[s].length})`).join(", "),
  `| DTOs ${v71.dtos.length} vs ${v66.dtos.length}, +${dtoAdded.length} -${dtoRemoved.length} moved ${moved.length}`,
  `| material 7.1: methods ${materialMethods.length}, dtos ${materialDtos71.length}; 6.6: methods ${materialMethods66.length}, dtos ${materialDtos66.length}`,
);
