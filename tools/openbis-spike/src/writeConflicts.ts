/**
 * AP5: concurrent updates, executeOperations rollback, deletion lifecycle, freeze.
 *
 * Writes captures/write/*.json and a summary captures/write/_summary.json.
 * Seed objects are only updated and restored; deletions are confirmed only for objects this
 * script creates (codes SPIKE_DEL_*). The frozen collection SPIKE_FROZEN_COLL stays (freezing
 * cannot be undone).
 *
 *   npm run write-conflicts
 */
import { OpenBisRpcError, RpcClient, errorText, loadEnv, readEnvVar } from "./rpc.js";

const env = loadEnv();
const admin = new RpcClient(env);
const user = new RpcClient(env);

const t = (type: string, fields: Record<string, unknown> = {}) => ({ "@type": `as.dto.${type}`, ...fields });
const objectId = (identifier: string) => t("sample.id.SampleIdentifier", { identifier });
const collectionId = (identifier: string) => t("experiment.id.ExperimentIdentifier", { identifier });
const projectId = (identifier: string) => t("project.id.ProjectIdentifier", { identifier });
const spaceId = (code: string) => t("space.id.SpacePermId", { permId: code });
const typeId = (code: string, entityKind: "SAMPLE" | "EXPERIMENT") => t("entitytype.id.EntityTypePermId", { permId: code, entityKind });
const fieldUpdate = (value: unknown) => t("common.update.FieldUpdateValue", { isModified: true, value });

const PROJ_A = "/SPIKE_A/SPIKE_PROJ_A";
const COLL_A = `${PROJ_A}/SPIKE_COLL_A`;
const OBJ_ALL = `${PROJ_A}/SPIKE_OBJ_ALL`;
const FROZEN = `${PROJ_A}/SPIKE_FROZEN`;
const PARENT_1 = `${PROJ_A}/SPIKE_PARENT_1`;
const SIMPLE = "SPIKE_SIMPLE";
const REASON = "API spike AP5 deletion test";

const OBJECT_FO = t("sample.fetchoptions.SampleFetchOptions", {
  properties: t("property.fetchoptions.PropertyFetchOptions"),
  modifier: t("person.fetchoptions.PersonFetchOptions"),
  parents: t("sample.fetchoptions.SampleFetchOptions"),
  children: t("sample.fetchoptions.SampleFetchOptions"),
});

interface Summary {
  step: string;
  ok: boolean;
  result?: unknown;
  error?: string;
}
const summary: Summary[] = [];
let n = 0;
const cap = (name: string) => ({ pkg: "write", name: `${String(++n).padStart(2, "0")}-${name}` });

/** Runs one call, records ok/error in the summary, never throws. */
async function attempt<T>(step: string, fn: (capture: { pkg: string; name: string }) => Promise<T>, describe?: (r: T) => unknown): Promise<T | undefined> {
  try {
    const r = await fn(cap(step));
    summary.push({ step, ok: true, result: describe ? describe(r) : undefined });
    return r;
  } catch (e) {
    const error = e instanceof OpenBisRpcError ? e.rpcError.message : errorText(e);
    summary.push({ step, ok: false, error: error.replace(/\s+/g, " ").slice(0, 400) });
    return undefined;
  }
}

interface Sample {
  permId: { permId: string };
  modificationDate: number;
  modifier?: { userId: string } | null;
  properties: Record<string, unknown>;
  parents?: { permId: { permId: string } }[] | null;
  children?: { permId: { permId: string } }[] | null;
}

async function getObject(client: RpcClient, identifier: string, capture?: { pkg: string; name: string }): Promise<Sample | undefined> {
  const m = await client.call<Record<string, Sample>>("getSamples", [[objectId(identifier)], OBJECT_FO], capture);
  return Object.values(m)[0];
}

const update = (client: RpcClient, identifier: string, fields: Record<string, unknown>, capture?: { pkg: string; name: string }) =>
  client.call("updateSamples", [[t("sample.update.SampleUpdate", { sampleId: objectId(identifier), ...fields })]], capture);

const createObject = (client: RpcClient, code: string, collection: string | null, extra: Record<string, unknown> = {}, capture?: { pkg: string; name: string }) =>
  client.call<{ permId: string }[]>(
    "createSamples",
    [
      [
        t("sample.create.SampleCreation", {
          typeId: typeId(SIMPLE, "SAMPLE"),
          code,
          spaceId: spaceId((extra.space as string) ?? "SPIKE_A"),
          projectId: projectId((extra.project as string) ?? PROJ_A),
          experimentId: collection ? collectionId(collection) : null,
          ...Object.fromEntries(Object.entries(extra).filter(([k]) => k !== "space" && k !== "project")),
        }),
      ],
    ],
    capture,
  );

const deleteObjects = (client: RpcClient, identifiers: string[], capture?: { pkg: string; name: string }) =>
  client.call<{ techId: number } | null>("deleteSamples", [identifiers.map(objectId), t("sample.delete.SampleDeletionOptions", { reason: REASON })], capture);

const deletionId = (d: { techId: number } | null | undefined) => (d ? t("deletion.id.DeletionTechId", { techId: d.techId }) : null);

async function exists(identifier: string): Promise<boolean> {
  return (await getObject(admin, identifier)) !== undefined;
}

/** Puts an object of this script into the trash and confirms the deletion (permanent). */
async function purge(identifiers: string[]): Promise<void> {
  const present: string[] = [];
  for (const i of identifiers) if (await exists(i)) present.push(i);
  if (!present.length) return;
  const d = await deleteObjects(admin, present);
  if (d) await admin.call("confirmDeletions", [[deletionId(d)]]);
}

// ---------------------------------------------------------------------------------------------
await admin.login();
await user.login(undefined, "spike_user", readEnvVar("SPIKE_USER_PASS"));
const restore = { SPIKE_VARCHAR: "plain text", SPIKE_INTEGER: "42", SPIKE_REAL: "3.14" };

try {
  // 1. Conflicts ------------------------------------------------------------------------------
  const a0 = await getObject(admin, OBJ_ALL, cap("conflict-load-admin"));
  const u0 = await getObject(user, OBJ_ALL, cap("conflict-load-user"));
  summary.push({ step: "conflict-load", ok: true, result: { adminSees: a0?.modificationDate, userSees: u0?.modificationDate } });

  // (a) same property: both write, neither knows about the other.
  await attempt("conflict-same-admin-writes", (k) => update(admin, OBJ_ALL, { properties: { SPIKE_VARCHAR: "written by admin" } }, k));
  await attempt("conflict-same-user-writes", (k) => update(user, OBJ_ALL, { properties: { SPIKE_VARCHAR: "written by spike_user" } }, k));
  const a1 = await getObject(admin, OBJ_ALL, cap("conflict-same-result"));
  summary.push({ step: "conflict-same-result", ok: true, result: { SPIKE_VARCHAR: a1?.properties.SPIKE_VARCHAR, modifier: a1?.modifier?.userId, modificationDate: a1?.modificationDate } });

  // (b) different properties.
  await attempt("conflict-diff-admin-writes", (k) => update(admin, OBJ_ALL, { properties: { SPIKE_INTEGER: "1001" } }, k));
  await attempt("conflict-diff-user-writes", (k) => update(user, OBJ_ALL, { properties: { SPIKE_REAL: "9.5" } }, k));
  const a2 = await getObject(admin, OBJ_ALL, cap("conflict-diff-result"));
  summary.push({ step: "conflict-diff-result", ok: true, result: { SPIKE_INTEGER: a2?.properties.SPIKE_INTEGER, SPIKE_REAL: a2?.properties.SPIKE_REAL, modifier: a2?.modifier?.userId } });

  // modificationDate on every update, also with properties:{}; resolution.
  const dates: number[] = [];
  for (let i = 0; i < 3; i++) {
    await update(admin, OBJ_ALL, { properties: {} });
    dates.push((await getObject(admin, OBJ_ALL))!.modificationDate);
  }
  await update(admin, OBJ_ALL, { properties: { SPIKE_INTEGER: "1001" } }); // same value as before
  dates.push((await getObject(admin, OBJ_ALL))!.modificationDate);
  summary.push({ step: "modificationDate-per-update", ok: true, result: { dates, allDifferent: new Set(dates).size === dates.length, msResolution: dates.some((d) => d % 1000 !== 0) } });

  // Is there any version or lock field? An unknown field in SampleUpdate:
  await attempt("update-with-unknown-version-field", (k) => update(admin, OBJ_ALL, { properties: {}, version: 5 }, k));

  // Simulated check-then-write as the client would do it (stale modificationDate detected).
  const stale = a0!.modificationDate;
  const current = (await getObject(admin, OBJ_ALL))!.modificationDate;
  summary.push({ step: "detect-stale-by-modificationDate", ok: true, result: { loaded: stale, current, conflictDetected: stale !== current } });

  await update(admin, OBJ_ALL, { properties: restore });

  // 2. executeOperations rollback ----------------------------------------------------------------
  const before = (await getObject(admin, OBJ_ALL))!.properties;
  const op = (props: Record<string, unknown>) =>
    t("sample.update.UpdateSamplesOperation", { updates: [t("sample.update.SampleUpdate", { sampleId: objectId(OBJ_ALL), properties: props })] });
  await attempt("executeOperations-3rd-fails", (k) =>
    admin.call(
      "executeOperations",
      [[op({ SPIKE_VARCHAR: "batch 1" }), op({ SPIKE_INTEGER: "11" }), op({ SPIKE_INTEGER: "not a number" })], t("operation.SynchronousOperationExecutionOptions", { executeInOrder: true })],
      k,
    ),
  );
  const after = (await getObject(admin, OBJ_ALL, cap("executeOperations-after-failure")))!.properties;
  summary.push({ step: "executeOperations-rolled-back", ok: true, result: { varcharBefore: before.SPIKE_VARCHAR, varcharAfter: after.SPIKE_VARCHAR, integerAfter: after.SPIKE_INTEGER, rolledBack: after.SPIKE_VARCHAR === before.SPIKE_VARCHAR && after.SPIKE_INTEGER === before.SPIKE_INTEGER } });

  // Same within updateSamples: one call with 2 updates, the 2nd invalid.
  await attempt("updateSamples-2nd-of-2-fails", (k) =>
    admin.call(
      "updateSamples",
      [[t("sample.update.SampleUpdate", { sampleId: objectId(OBJ_ALL), properties: { SPIKE_VARCHAR: "multi 1" } }), t("sample.update.SampleUpdate", { sampleId: objectId(`${PROJ_A}/SPIKE_PROPS_MATRIX`), properties: { SPIKE_INTEGER: "x" } })]],
      k,
    ),
  );
  const after2 = (await getObject(admin, OBJ_ALL))!.properties;
  summary.push({ step: "updateSamples-rolled-back", ok: true, result: { varcharAfter: after2.SPIKE_VARCHAR, rolledBack: after2.SPIKE_VARCHAR === before.SPIKE_VARCHAR } });

  // Asynchronous execution (brief look).
  const asyncResult = await attempt(
    "executeOperations-async",
    (k) =>
      admin.call<{ executionId: { permId: string } }>(
        "executeOperations",
        [[op({ SPIKE_VARCHAR: "async" })], t("operation.AsynchronousOperationExecutionOptions", { description: "API spike AP5 async", executeInOrder: true })],
        k,
      ),
    (r) => ({ executionId: r?.executionId?.permId }),
  );
  if (asyncResult?.executionId) {
    for (let i = 0; i < 10; i++) {
      await new Promise((r) => setTimeout(r, 1000));
      const m = await admin.call<Record<string, { state: string }>>("getOperationExecutions", [
        [t("operation.id.OperationExecutionPermId", { permId: asyncResult.executionId.permId })],
        t("operation.fetchoptions.OperationExecutionFetchOptions", { summary: t("operation.fetchoptions.OperationExecutionSummaryFetchOptions"), details: t("operation.fetchoptions.OperationExecutionDetailsFetchOptions") }),
      ], i === 0 ? cap("getOperationExecutions-first") : undefined);
      const state = Object.values(m)[0]?.state;
      if (state === "FINISHED" || state === "FAILED") {
        await admin.call("getOperationExecutions", [[t("operation.id.OperationExecutionPermId", { permId: asyncResult.executionId.permId })], t("operation.fetchoptions.OperationExecutionFetchOptions", { summary: t("operation.fetchoptions.OperationExecutionSummaryFetchOptions"), details: t("operation.fetchoptions.OperationExecutionDetailsFetchOptions") })], cap("getOperationExecutions-final"));
        summary.push({ step: "executeOperations-async-final", ok: true, result: { state, polls: i + 1 } });
        break;
      }
    }
  }
  await update(admin, OBJ_ALL, { properties: restore });

  // 3. Deletion lifecycle ------------------------------------------------------------------------
  const TMP = `${PROJ_A}/SPIKE_DEL_TMP`;
  await purge([TMP]);
  await attempt("delete-create-tmp", (k) => createObject(admin, "SPIKE_DEL_TMP", COLL_A, {}, k));
  const d1 = await attempt("delete-tmp-to-trash", (k) => deleteObjects(admin, [TMP], k), (r) => r);
  await attempt("delete-get-trashed-object", (k) => admin.call("getSamples", [[objectId(TMP)], OBJECT_FO], k), (r) => ({ found: Object.keys(r as object).length }));
  await attempt(
    "delete-searchDeletions",
    (k) => admin.call<{ objects: unknown[] }>("searchDeletions", [t("deletion.search.DeletionSearchCriteria"), t("deletion.fetchoptions.DeletionFetchOptions", { deletedObjects: t("deletion.fetchoptions.DeletedObjectFetchOptions") })], k),
    (r) => ({ deletions: r.objects.length }),
  );
  await attempt("delete-revertDeletions", (k) => admin.call("revertDeletions", [[deletionId(d1)]], k));
  summary.push({ step: "delete-after-revert-exists", ok: true, result: { exists: await exists(TMP) } });
  const d2 = await attempt("delete-tmp-again", (k) => deleteObjects(admin, [TMP], k), (r) => r);
  await attempt("delete-confirmDeletions", (k) => admin.call("confirmDeletions", [[deletionId(d2)]], k));
  summary.push({ step: "delete-after-confirm-exists", ok: true, result: { exists: await exists(TMP) } });
  await attempt("delete-confirm-twice", (k) => admin.call("confirmDeletions", [[deletionId(d2)]], k));
  await attempt("delete-unknown-object", (k) => deleteObjects(admin, [`${PROJ_A}/SPIKE_DOES_NOT_EXIST`], k), (r) => r);

  // Parent with children.
  const DP = `${PROJ_A}/SPIKE_DEL_PARENT`;
  const DC = `${PROJ_A}/SPIKE_DEL_CHILD`;
  await purge([DC, DP]);
  await createObject(admin, "SPIKE_DEL_PARENT", COLL_A);
  await createObject(admin, "SPIKE_DEL_CHILD", COLL_A, { parentIds: [objectId(DP)] });
  const dp = await attempt("delete-parent-with-child", (k) => deleteObjects(admin, [DP], k), (r) => r);
  const child = await getObject(admin, DC, cap("delete-child-after-parent-trashed"));
  summary.push({ step: "delete-child-parents-after", ok: true, result: { childExists: !!child, parents: child?.parents?.length } });
  await attempt("delete-revert-parent", (k) => admin.call("revertDeletions", [[deletionId(dp)]], k));
  const childAfterRevert = await getObject(admin, DC);
  summary.push({ step: "delete-child-parents-after-revert", ok: true, result: { parents: childAfterRevert?.parents?.length } });
  await purge([DC, DP]);

  // Frozen collection (created once, stays).
  const FROZEN_COLL = `${PROJ_A}/SPIKE_FROZEN_COLL`;
  const IN_FROZEN = `${PROJ_A}/SPIKE_DEL_IN_FROZEN_COLL`;
  const fc = await admin.call<Record<string, unknown>>("getExperiments", [[collectionId(FROZEN_COLL)], t("experiment.fetchoptions.ExperimentFetchOptions")]);
  if (!Object.keys(fc).length) {
    await admin.call("createExperiments", [[t("experiment.create.ExperimentCreation", { typeId: typeId("COLLECTION", "EXPERIMENT"), code: "SPIKE_FROZEN_COLL", projectId: projectId(PROJ_A) })]]);
    await createObject(admin, "SPIKE_DEL_IN_FROZEN_COLL", FROZEN_COLL);
    await attempt("freeze-collection", (k) =>
      admin.call("updateExperiments", [[t("experiment.update.ExperimentUpdate", { experimentId: collectionId(FROZEN_COLL), freeze: true, freezeForSamples: true, freezeForDataSets: true })]], k),
    );
  }
  const dfc = await attempt("delete-object-in-frozen-collection", (k) => deleteObjects(admin, [IN_FROZEN], k), (r) => r);
  if (dfc) await admin.call("revertDeletions", [[deletionId(dfc)]]);
  await attempt("create-object-in-frozen-collection", (k) => createObject(admin, "SPIKE_DEL_NEW_IN_FROZEN", FROZEN_COLL, {}, k));
  await attempt("delete-frozen-collection", (k) => admin.call("deleteExperiments", [[collectionId(FROZEN_COLL)], t("experiment.delete.ExperimentDeletionOptions", { reason: REASON })], k), (r) => r);

  // Space and project with content (throwaway space).
  const DS = "SPIKE_DEL_SPACE";
  const DPROJ = `/${DS}/SPIKE_DEL_PROJ`;
  const DOBJ = `${DPROJ}/SPIKE_DEL_OBJ`;
  const sp = await admin.call<Record<string, unknown>>("getSpaces", [[spaceId(DS)], t("space.fetchoptions.SpaceFetchOptions")]);
  if (!Object.keys(sp).length) await admin.call("createSpaces", [[t("space.create.SpaceCreation", { code: DS, description: "API spike AP5, deleted again" })]]);
  const pr = await admin.call<Record<string, unknown>>("getProjects", [[projectId(DPROJ)], t("project.fetchoptions.ProjectFetchOptions")]);
  if (!Object.keys(pr).length) await admin.call("createProjects", [[t("project.create.ProjectCreation", { code: "SPIKE_DEL_PROJ", spaceId: spaceId(DS) })]]);
  if (!(await exists(DOBJ))) await createObject(admin, "SPIKE_DEL_OBJ", null, { space: DS, project: DPROJ });
  await attempt("delete-project-with-content", (k) => admin.call("deleteProjects", [[projectId(DPROJ)], t("project.delete.ProjectDeletionOptions", { reason: REASON })], k));
  await attempt("delete-space-with-content", (k) => admin.call("deleteSpaces", [[spaceId(DS)], t("space.delete.SpaceDeletionOptions", { reason: REASON })], k));
  // Object only in the trash still blocks?
  const dobj = await deleteObjects(admin, [DOBJ]);
  await attempt("delete-project-object-in-trash", (k) => admin.call("deleteProjects", [[projectId(DPROJ)], t("project.delete.ProjectDeletionOptions", { reason: REASON })], k));
  if (await (async () => Object.keys(await admin.call<Record<string, unknown>>("getProjects", [[projectId(DPROJ)], t("project.fetchoptions.ProjectFetchOptions")])).length > 0)()) {
    await admin.call("confirmDeletions", [[deletionId(dobj)]]);
    await attempt("delete-project-after-confirm", (k) => admin.call("deleteProjects", [[projectId(DPROJ)], t("project.delete.ProjectDeletionOptions", { reason: REASON })], k));
  } else {
    await admin.call("confirmDeletions", [[deletionId(dobj)]]).catch(() => undefined);
  }
  await attempt("delete-empty-space", (k) => admin.call("deleteSpaces", [[spaceId(DS)], t("space.delete.SpaceDeletionOptions", { reason: REASON })], k));

  // Rights: spike_user deletes and confirms.
  const UT = `${PROJ_A}/SPIKE_DEL_BY_USER`;
  await purge([UT]);
  await createObject(admin, "SPIKE_DEL_BY_USER", COLL_A);
  const du = await attempt("delete-as-spike_user", (k) => deleteObjects(user, [UT], k), (r) => r);
  if (du) await attempt("confirm-as-spike_user", (k) => user.call("confirmDeletions", [[deletionId(du)]], k));
  await purge([UT]);

  // 4. Freeze ----------------------------------------------------------------------------------
  // SPIKE_FROZEN was frozen with freeze=true only (no freezeForParents/Children/...). Every
  // accepted change is undone right away; the object is addressed by permId because a move
  // changes its identifier.
  const frozen = (await getObject(admin, FROZEN))!;
  const fid = t("sample.id.SamplePermId", { permId: frozen.permId.permId });
  const updFrozen = (fields: Record<string, unknown>, k?: { pkg: string; name: string }) => admin.call("updateSamples", [[t("sample.update.SampleUpdate", { sampleId: fid, ...fields })]], k);
  const parentList = (action: "Add" | "Remove") => t("common.update.IdListUpdateValue", { actions: [t(`common.update.ListUpdateAction${action}`, { items: [objectId(PARENT_1)] })] });
  // SPIKE_SIMPLE has no properties, so a second frozen object of type SPIKE_ALL_TYPES is created
  // once for the property test (it stays: frozen objects cannot be deleted).
  const FROZEN_PROPS = `${PROJ_A}/SPIKE_FROZEN_PROPS`;
  if (!(await exists(FROZEN_PROPS))) {
    await admin.call("createSamples", [[t("sample.create.SampleCreation", { typeId: typeId("SPIKE_ALL_TYPES", "SAMPLE"), code: "SPIKE_FROZEN_PROPS", spaceId: spaceId("SPIKE_A"), projectId: projectId(PROJ_A), experimentId: collectionId(COLL_A), properties: { SPIKE_MANDATORY: "required value", SPIKE_VARCHAR: "frozen value" } })]]);
    await update(admin, FROZEN_PROPS, { freeze: true });
  }
  await attempt("frozen-update-property", (k) => update(admin, FROZEN_PROPS, { properties: { SPIKE_VARCHAR: "changed" } }, k));
  await attempt("frozen-update-empty-properties", (k) => update(admin, FROZEN_PROPS, { properties: {} }, k));
  if (await attempt("frozen-add-parent", (k) => updFrozen({ parentIds: parentList("Add") }, k)) !== undefined) await updFrozen({ parentIds: parentList("Remove") });
  if (
    (await attempt("frozen-add-as-child-of-other", (k) =>
      update(admin, PARENT_1, { childIds: t("common.update.IdListUpdateValue", { actions: [t("common.update.ListUpdateActionAdd", { items: [fid] })] }) }, k),
    )) !== undefined
  )
    await updFrozen({ parentIds: parentList("Remove") });
  if (await attempt("frozen-move", (k) => updFrozen({ experimentId: fieldUpdate(collectionId("/SPIKE_B/SPIKE_PROJ_B/SPIKE_COLL_B")) }, k)) !== undefined)
    await updFrozen({ experimentId: fieldUpdate(collectionId(COLL_A)) });
  await attempt("frozen-unfreeze", (k) => updFrozen({ freeze: false }, k));
  const stillFrozen = await admin.call<Record<string, { frozen: boolean }>>("getSamples", [[fid], t("sample.fetchoptions.SampleFetchOptions")]);
  summary.push({ step: "frozen-after-unfreeze", ok: true, result: { frozen: Object.values(stillFrozen)[0]?.frozen } });
  const dfz = await attempt("frozen-delete", (k) => admin.call<{ techId: number } | null>("deleteSamples", [[fid], t("sample.delete.SampleDeletionOptions", { reason: REASON })], k), (r) => r);
  if (dfz) await admin.call("revertDeletions", [[deletionId(dfz)]]);
  const frozenNow = await getObject(admin, FROZEN, cap("frozen-after"));
  summary.push({ step: "frozen-after", ok: true, result: { exists: !!frozenNow, parents: frozenNow?.parents?.length, properties: frozenNow?.properties } });
} finally {
  await update(admin, OBJ_ALL, { properties: restore }).catch(() => undefined);
  admin.writeCapture({ pkg: "write", name: "_summary" }, summary);
  await user.logout();
  await admin.logout();
}
for (const s of summary) console.log(`${s.ok ? "ok " : "ERR"} ${s.step}: ${s.ok ? JSON.stringify(s.result ?? "") : s.error}`.slice(0, 260));
