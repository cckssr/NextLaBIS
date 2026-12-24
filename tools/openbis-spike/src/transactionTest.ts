/**
 * Open point B: can a conflict check and a save be made atomic?
 *
 * Part 1 (7.1 only, needs the interactive session key in the process environment as
 * OPENBIS_TX_KEY; it is masked as <TX_KEY> in every capture and never printed): the V3 transaction
 * API (rmi-transaction-coordinator.json: beginTransaction, executeOperation, commitTransaction,
 * rollbackTransaction) with two sessions, A = admin and B = spike_user (USER on SPIKE_A):
 *   1. read-then-write: A begins and reads X, B updates X outside, A updates X and commits.
 *   2. write-then-read: A begins and updates X (row lock?), B updates X outside (blocked? how long?),
 *      A reads X and commits.
 *   3. abandoned: A begins and updates X and never commits; B reads and updates; then A rolls back.
 * Part 2 (both versions): one executeOperations call with a read and a write; no version field.
 *
 * X is an object the script creates (SPIKE_TX_OBJ in SPIKE_COLL_A) and deletes again. Every
 * transaction the script began is rolled back in the end (errors ignored).
 *
 *   OPENBIS_TX_KEY=… npm run transaction-test
 */
import { randomUUID } from "node:crypto";
import { OpenBisRpcError, RpcClient, TARGET, errorText, loadEnv, readEnvVar } from "./rpc.js";

const t = (type: string, fields: Record<string, unknown> = {}) => ({ "@type": `as.dto.${type}`, ...fields });
const COLL = "/SPIKE_A/SPIKE_PROJ_A/SPIKE_COLL_A";
const CODE = "SPIKE_TX_OBJ";
const X = t("sample.id.SampleIdentifier", { identifier: `/SPIKE_A/SPIKE_PROJ_A/${CODE}` });
const BLOCK_WAIT_MS = 20000;
const KEY = process.env.OPENBIS_TX_KEY?.trim();
if (KEY) RpcClient.namedSecrets.set(KEY, "<TX_KEY>");

const env = loadEnv();
const A = new RpcClient(env);
await A.login();
const B = new RpcClient(env);
const userPass = TARGET === "7.1" ? readEnvVar("SPIKE_USER_PASS") : undefined;
const pkg = "transaction";
const cap = (name: string) => ({ pkg, name });
const summary: Record<string, unknown> = { target: TARGET };
const begun: { client: RpcClient; id: string }[] = [];

const read = async (c: RpcClient, name?: string) => {
  const r = await c.call<Record<string, { properties: Record<string, string>; modificationDate: number; modifier: { userId: string } }>>("getSamples", [[X], t("sample.fetchoptions.SampleFetchOptions", { properties: t("property.fetchoptions.PropertyFetchOptions"), modifier: t("person.fetchoptions.PersonFetchOptions") })], name ? cap(name) : undefined);
  const o = Object.values(r)[0];
  return { value: o?.properties.SPIKE_VARCHAR, modificationDate: o?.modificationDate, modifier: o?.modifier?.userId };
};
const update = (c: RpcClient, value: string, name?: string) => c.call("updateSamples", [[t("sample.update.SampleUpdate", { sampleId: X, properties: { SPIKE_VARCHAR: value } })]], name ? cap(name) : undefined);
const timed = async <T>(p: Promise<T>) => {
  const started = Date.now();
  try {
    return { ok: true, ms: Date.now() - started, result: await p.then((r) => r) };
  } catch (e) {
    return { ok: false, ms: Date.now() - started, error: errorText(e).split("\n")[0].slice(0, 300) };
  }
};
/** Waits at most ms for p; reports "pending" if it has not settled (the request keeps running). */
const settleWithin = async <T>(p: Promise<T>, ms: number) => {
  const started = Date.now();
  let state: Record<string, unknown> = { pending: true, waitedMs: ms };
  await Promise.race([
    p.then(
      (r) => (state = { pending: false, ok: true, ms: Date.now() - started, result: r ?? null }),
      (e) => (state = { pending: false, ok: false, ms: Date.now() - started, error: errorText(e).split("\n")[0].slice(0, 300) }),
    ),
    new Promise((r) => setTimeout(r, ms)),
  ]);
  return state;
};

/** Transaction of one session against the coordinator. */
class Tx {
  readonly id = randomUUID();
  private readonly coord: RpcClient;
  constructor(
    private readonly c: RpcClient,
    private readonly label: string,
  ) {
    this.coord = new RpcClient(env, "/openbis/openbis/rmi-transaction-coordinator.json");
    this.coord.useToken(c.sessionToken); // for masking only
  }
  begin() {
    begun.push({ client: this.c, id: this.id });
    return this.coord.raw("beginTransaction", [this.id, this.c.sessionToken, KEY], cap(`${this.label}-begin`));
  }
  op(method: string, params: unknown[], name: string) {
    return this.coord.raw("executeOperation", [this.id, this.c.sessionToken, KEY, "application-server", method, [this.c.sessionToken, ...params]], cap(`${this.label}-${name}`));
  }
  read(name: string) {
    return this.op("getSamples", [[X], t("sample.fetchoptions.SampleFetchOptions", { properties: t("property.fetchoptions.PropertyFetchOptions") })], name);
  }
  update(value: string, name: string) {
    return this.op("updateSamples", [[t("sample.update.SampleUpdate", { sampleId: X, properties: { SPIKE_VARCHAR: value } })]], name);
  }
  commit() {
    return this.coord.raw("commitTransaction", [this.id, this.c.sessionToken, KEY], cap(`${this.label}-commit`));
  }
  rollback(name = "rollback") {
    return this.coord.raw("rollbackTransaction", [this.id, this.c.sessionToken, KEY], cap(`${this.label}-${name}`));
  }
}

const deleteX = async () => {
  const found = await A.call<Record<string, { permId: { permId: string } }>>("getSamples", [[X], t("sample.fetchoptions.SampleFetchOptions")]);
  const ids = Object.values(found).map((o) => t("sample.id.SamplePermId", { permId: o.permId.permId }));
  if (!ids.length) return false;
  const d = await A.call<{ techId: number } | null>("deleteSamples", [ids, t("sample.delete.SampleDeletionOptions", { reason: "API spike transaction test" })]);
  if (d) await A.call("confirmDeletions", [[t("deletion.id.DeletionTechId", { techId: d.techId })]]);
  return true;
};

try {
  await deleteX(); // leftover of an aborted run
  await A.call("createSamples", [[t("sample.create.SampleCreation", { typeId: t("entitytype.id.EntityTypePermId", { permId: "SPIKE_ALL_TYPES", entityKind: "SAMPLE" }), experimentId: t("experiment.id.ExperimentIdentifier", { identifier: COLL }), spaceId: t("space.id.SpacePermId", { permId: "SPIKE_A" }), projectId: t("project.id.ProjectIdentifier", { identifier: "/SPIKE_A/SPIKE_PROJ_A" }), code: CODE, properties: { SPIKE_MANDATORY: "required value", SPIKE_VARCHAR: "initial" } })]], cap("create-x"));

  // Part 2 (both versions): one executeOperations call with a read and a write.
  const mixed = await timed(
    A.call("executeOperations", [
      [t("sample.get.GetSamplesOperation", { objectIds: [X], fetchOptions: t("sample.fetchoptions.SampleFetchOptions", { properties: t("property.fetchoptions.PropertyFetchOptions") }) }), t("sample.update.UpdateSamplesOperation", { updates: [t("sample.update.SampleUpdate", { sampleId: X, properties: { SPIKE_VARCHAR: "mixed op" } })] })],
      t("operation.SynchronousOperationExecutionOptions", { executeInOrder: true }),
    ], cap("execute-operations-read-and-write")),
  );
  summary.executeOperationsReadAndWrite = { ok: mixed.ok, error: mixed.error, after: await read(A) };
  await update(A, "initial");

  if (TARGET !== "7.1") {
    summary.transactions = "not available on 20.10 (no rmi-transaction-coordinator)";
    summary.coordinatorProbe = await timed(new RpcClient(env, "/openbis/openbis/rmi-transaction-coordinator.json").raw("beginTransaction", [randomUUID(), A.sessionToken, "x"], cap("coordinator-probe")));
  } else {
    // Without the right key: refused?
    const wrongKey = new RpcClient(env, "/openbis/openbis/rmi-transaction-coordinator.json");
    wrongKey.useToken(A.sessionToken); // for masking only
    summary.beginWithWrongKey = await timed(wrongKey.raw("beginTransaction", [randomUUID(), A.sessionToken, "wrong-key"], cap("begin-wrong-key")));
  }
  if (TARGET === "7.1" && !KEY) {
    summary.transactions = "skipped: OPENBIS_TX_KEY not set";
  } else if (TARGET === "7.1") {
    if (!userPass) throw new Error("Missing SPIKE_USER_PASS in .env");
    await B.login(undefined, "spike_user", userPass);


    // Case 1: read-then-write.
    {
      const tx = new Tx(A, "case1");
      const steps: Record<string, unknown> = {};
      steps.begin = await timed(tx.begin());
      steps.aReadInTx = await timed(tx.read("read"));
      steps.bUpdateOutside = await settleWithin(update(B, "written by B", "case1-b-update"), BLOCK_WAIT_MS);
      steps.aUpdateInTx = await timed(tx.update("written by A in tx", "update"));
      steps.commit = await timed(tx.commit());
      steps.final = await read(A, "case1-final");
      summary.case1ReadThenWrite = steps;
      await update(A, "initial");
    }

    // Case 2: write-then-read (row lock).
    {
      const tx = new Tx(A, "case2");
      const steps: Record<string, unknown> = {};
      steps.begin = await timed(tx.begin());
      steps.aUpdateInTx = await timed(tx.update("written by A in tx", "update"));
      const bStarted = Date.now();
      const bUpdate = update(B, "written by B", "case2-b-update");
      steps.bUpdateOutsideWithin20s = await settleWithin(bUpdate, BLOCK_WAIT_MS);
      steps.bReadOutside = await timed(read(B, "case2-b-read"));
      steps.aReadInTx = await timed(tx.read("read"));
      steps.commit = await timed(tx.commit());
      const bEnd = await timed(bUpdate);
      steps.bUpdateOutsideFinal = { ...bEnd, msSinceStart: Date.now() - bStarted };
      steps.final = await read(A, "case2-final");
      summary.case2WriteThenRead = steps;
      await update(A, "initial");
    }

    // Case 3: abandoned transaction (no commit), then explicit rollback.
    {
      const tx = new Tx(A, "case3");
      const steps: Record<string, unknown> = {};
      steps.begin = await timed(tx.begin());
      steps.aUpdateInTx = await timed(tx.update("uncommitted A", "update"));
      steps.bRead = await timed(read(B, "case3-b-read"));
      const bUpdate = update(B, "written by B while A open", "case3-b-update");
      steps.bUpdateWithin20s = await settleWithin(bUpdate, BLOCK_WAIT_MS);
      steps.aLogoutWithOpenTx = "not tested (would leave the transaction to the server timeout)";
      steps.rollback = await timed(tx.rollback());
      steps.bUpdateFinal = await timed(bUpdate);
      steps.final = await read(A, "case3-final");
      steps.rollbackAgain = await timed(tx.rollback("rollback-again"));
      summary.case3Abandoned = steps;
    }
  }
} catch (e) {
  summary.error = errorText(e);
  if (e instanceof OpenBisRpcError) summary.rpcError = e.rpcError.message.slice(0, 500);
} finally {
  // Leave no transaction open.
  const rollbacks: unknown[] = [];
  for (const b of begun) {
    const coord = new RpcClient(env, "/openbis/openbis/rmi-transaction-coordinator.json");
    rollbacks.push({ id: b.id, ...(await timed(coord.raw("rollbackTransaction", [b.id, b.client.sessionToken, KEY]))) });
  }
  summary.finalRollbacks = rollbacks;
  summary.deletedX = await deleteX().catch((e) => errorText(e));
  A.writeCapture(cap("_summary"), summary);
  console.log(A.mask(JSON.stringify(summary, null, 1)).slice(0, 6000));
  await B.logout().catch(() => undefined);
  await A.logout();
}
