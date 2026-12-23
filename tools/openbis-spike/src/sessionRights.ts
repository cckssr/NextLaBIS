/**
 * AP6: sessions, personal access tokens (PATs), rights per user, server identifiers.
 *
 * Writes captures/session/*.json and captures/session/_summary.json. PAT hashes and session
 * tokens are masked in every capture. PATs created here are valid for one hour and deleted at
 * the end.
 *
 *   npm run session-rights
 */
import { OpenBisRpcError, RpcClient, errorText, loadEnv, readEnvVar } from "./rpc.js";

const env = loadEnv();
const t = (type: string, fields: Record<string, unknown> = {}) => ({ "@type": `as.dto.${type}`, ...fields });
const objectId = (identifier: string) => t("sample.id.SampleIdentifier", { identifier });
const collectionId = (identifier: string) => t("experiment.id.ExperimentIdentifier", { identifier });
const projectId = (identifier: string) => t("project.id.ProjectIdentifier", { identifier });
const spaceId = (code: string) => t("space.id.SpacePermId", { permId: code });
const personId = (userId: string) => t("person.id.PersonPermId", { permId: userId });
const typeId = (code: string) => t("entitytype.id.EntityTypePermId", { permId: code, entityKind: "SAMPLE" });

const PROJ_A = "/SPIKE_A/SPIKE_PROJ_A";
const COLL_A = `${PROJ_A}/SPIKE_COLL_A`;
const PROJ_B = "/SPIKE_B/SPIKE_PROJ_B";
const COLL_B = `${PROJ_B}/SPIKE_COLL_B`;
const OBJ_ALL = `${PROJ_A}/SPIKE_OBJ_ALL`;
const OBJ_B = `${PROJ_B}/SPIKE_OBJ_B`;
const REASON = "API spike AP6";
const HOUR = 3600 * 1000;

interface Summary {
  step: string;
  ok: boolean;
  result?: unknown;
  error?: string;
}
const summary: Summary[] = [];
let n = 0;
const cap = (name: string) => ({ pkg: "session", name: `${String(++n).padStart(2, "0")}-${name}` });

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

// getSessionInformation takes no fetch options (the server returns person and creatorPerson itself).
const OBJECT_FO = t("sample.fetchoptions.SampleFetchOptions", { properties: t("property.fetchoptions.PropertyFetchOptions") });

const admin = new RpcClient(env);
const clients: Record<string, RpcClient> = { admin };
const passwords: Record<string, string | undefined> = { spike_user: readEnvVar("SPIKE_USER_PASS"), spike_observer: readEnvVar("SPIKE_OBSERVER_PASS") };
const patIds: { permId: string }[] = [];
let adminPatHash: string | undefined;

try {
  // 1. Session ---------------------------------------------------------------------------------
  await admin.login(cap("login-admin"));
  await attempt("getSessionInformation-admin", (k) => admin.call("getSessionInformation", [], k), (r) => {
    const s = r as Record<string, unknown>;
    return { fields: Object.keys(s), userName: s.userName, homeGroupCode: s.homeGroupCode, personalAccessTokenSession: s.personalAccessTokenSession };
  });
  await attempt("isSessionActive-admin", (k) => admin.call("isSessionActive", [], k), (r) => r);
  await attempt("getServerPublicInformation", (k) => admin.raw("getServerPublicInformation", [], k), (r) => r);
  await attempt("getServerInformation-keys", (k) => admin.call("getServerInformation", [], k), (r) => Object.keys(r as object));

  // Logged-out and invalid tokens.
  const tmp = new RpcClient(env);
  await tmp.login();
  const oldToken = tmp.sessionToken;
  await tmp.logout();
  tmp.useToken(oldToken);
  await attempt("isSessionActive-after-logout", (k) => tmp.call("isSessionActive", [], k), (r) => r);
  await attempt("getSamples-after-logout", (k) => tmp.call("getSamples", [[objectId(OBJ_ALL)], OBJECT_FO], k));
  await attempt("logout-twice", (k) => tmp.call("logout", [], k));
  tmp.useToken("admin-260101000000000x0123456789ABCDEF0123456789ABCDEF");
  await attempt("getSamples-invalid-token", (k) => tmp.call("getSamples", [[objectId(OBJ_ALL)], OBJECT_FO], k));
  await attempt("isSessionActive-invalid-token", (k) => tmp.call("isSessionActive", [], k), (r) => r);
  tmp.useToken("garbage");
  await attempt("getSamples-garbage-token", (k) => tmp.call("getSamples", [[objectId(OBJ_ALL)], OBJECT_FO], k));
  await attempt("login-wrong-password", (k) => new RpcClient(env).raw("login", ["admin", "wrong-password"], k), (r) => ({ result: r }));
  await attempt("login-unknown-user", (k) => new RpcClient(env).raw("login", ["nobody", "x"], k), (r) => ({ result: r }));

  // 2. Personal access tokens ------------------------------------------------------------------
  const now = Date.now();
  const patCreation = (owner: string | null, validToDate: number, sessionName = "spike-pat") =>
    t("pat.create.PersonalAccessTokenCreation", { ownerId: owner ? personId(owner) : null, sessionName, validFromDate: now, validToDate });
  const created = await attempt("pat-create-admin", () => admin.call<{ permId: string }[]>("createPersonalAccessTokens", [[patCreation(null, now + HOUR)]]), (r) => ({ count: r.length }));
  if (created) patIds.push(...created);
  await attempt("pat-create-too-long", () => admin.call<{ permId: string }[]>("createPersonalAccessTokens", [[patCreation(null, now + 40 * 24 * HOUR, "spike-pat-long")]]), (r) => {
    patIds.push(...r);
    return { count: r.length };
  });
  const forUser = await attempt("pat-create-admin-for-spike_user", () => admin.call<{ permId: string }[]>("createPersonalAccessTokens", [[patCreation("spike_user", now + HOUR, "spike-pat-for-user")]]), (r) => ({ count: r.length }));
  if (forUser) patIds.push(...forUser);

  const user = new RpcClient(env);
  await user.login(undefined, "spike_user", passwords.spike_user);
  clients.spike_user = user;
  const own = await attempt("pat-create-spike_user-own", () => user.call<{ permId: string }[]>("createPersonalAccessTokens", [[patCreation(null, now + HOUR, "spike-pat-user-own")]]), (r) => ({ count: r.length }));
  if (own) patIds.push(...own);
  await attempt("pat-create-spike_user-for-admin", () => user.call<{ permId: string }[]>("createPersonalAccessTokens", [[patCreation("admin", now + HOUR, "spike-pat-user-for-admin")]]), (r) => {
    patIds.push(...r);
    return { count: r.length };
  });

  const pats = await admin.call<Record<string, { hash: string; owner?: { userId: string }; sessionName: string; validToDate: number; validFromDate: number }>>(
    "getPersonalAccessTokens",
    [patIds.map((p) => t("pat.id.PersonalAccessTokenPermId", { permId: p.permId })), t("pat.fetchoptions.PersonalAccessTokenFetchOptions", { owner: t("person.fetchoptions.PersonFetchOptions"), registrator: t("person.fetchoptions.PersonFetchOptions"), modifier: t("person.fetchoptions.PersonFetchOptions") })],
  );
  for (const p of Object.values(pats)) RpcClient.extraSecrets.add(p.hash);
  for (const p of patIds) RpcClient.extraSecrets.add(p.permId);
  // Re-read with capture now that the hashes are registered for masking.
  await admin.call("getPersonalAccessTokens", [patIds.map((p) => t("pat.id.PersonalAccessTokenPermId", { permId: p.permId })), t("pat.fetchoptions.PersonalAccessTokenFetchOptions", { owner: t("person.fetchoptions.PersonFetchOptions") })], cap("pat-get"));
  summary.push({ step: "pat-list", ok: true, result: Object.values(pats).map((p) => ({ owner: p.owner?.userId, sessionName: p.sessionName, validHours: Math.round((p.validToDate - p.validFromDate) / HOUR), hashPrefix: p.hash.split("-").slice(0, 2).join("-") })) });
  await attempt("pat-search-as-spike_user", (k) => user.call<{ objects: unknown[] }>("searchPersonalAccessTokens", [t("pat.search.PersonalAccessTokenSearchCriteria"), t("pat.fetchoptions.PersonalAccessTokenFetchOptions")], k), (r) => ({ visible: r.objects.length }));

  const adminPat = Object.values(pats).find((p) => p.sessionName === "spike-pat");
  if (adminPat) {
    adminPatHash = adminPat.hash;
    const pc = new RpcClient(env);
    pc.useToken(adminPat.hash);
    await attempt("pat-getSessionInformation", (k) => pc.call("getSessionInformation", [], k), (r) => {
      const s = r as Record<string, unknown>;
      return { userName: s.userName, personalAccessTokenSession: s.personalAccessTokenSession, personalAccessTokenSessionName: s.personalAccessTokenSessionName, sessionTokenIsPat: s.sessionToken === adminPat.hash };
    });
    await attempt("pat-getSamples", (k) => pc.call("getSamples", [[objectId(OBJ_ALL)], OBJECT_FO], k), (r) => ({ found: Object.keys(r as object).length }));
    await attempt("pat-searchSamples", (k) => pc.call<{ totalCount: number }>("searchSamples", [t("sample.search.SampleSearchCriteria"), t("sample.fetchoptions.SampleFetchOptions")], k), (r) => ({ totalCount: r.totalCount }));
    await attempt("pat-updateSamples", (k) => pc.call("updateSamples", [[t("sample.update.SampleUpdate", { sampleId: objectId(OBJ_ALL), properties: { SPIKE_VARCHAR: "written with PAT" } })]], k));
    const m = await admin.call<Record<string, { modifier: { userId: string }; properties: Record<string, string> }>>("getSamples", [[objectId(OBJ_ALL)], t("sample.fetchoptions.SampleFetchOptions", { properties: t("property.fetchoptions.PropertyFetchOptions"), modifier: t("person.fetchoptions.PersonFetchOptions") })]);
    const o = Object.values(m)[0];
    summary.push({ step: "pat-update-modifier", ok: true, result: { modifier: o.modifier.userId, value: o.properties.SPIKE_VARCHAR } });
    await admin.call("updateSamples", [[t("sample.update.SampleUpdate", { sampleId: objectId(OBJ_ALL), properties: { SPIKE_VARCHAR: "plain text" } })]]);
    await attempt("pat-logout", (k) => pc.call("logout", [], k));
    await attempt("pat-after-logout-getSamples", (k) => pc.call("getSamples", [[objectId(OBJ_ALL)], OBJECT_FO], k), (r) => ({ found: Object.keys(r as object).length }));
    await attempt("pat-isSessionActive", (k) => pc.call("isSessionActive", [], k), (r) => r);
  }

  // 3. Rights matrix ---------------------------------------------------------------------------
  const observer = new RpcClient(env);
  await observer.login(undefined, "spike_observer", passwords.spike_observer);
  clients.spike_observer = observer;
  const rights: Record<string, Record<string, unknown>> = {};
  for (const [name, c] of Object.entries(clients)) {
    const row: Record<string, unknown> = {};
    rights[name] = row;
    const step = async <T>(key: string, fn: (k: { pkg: string; name: string }) => Promise<T>, describe: (r: T) => unknown = () => "ok") => {
      const r = await attempt(`rights-${name}-${key}`, fn, describe);
      const last = summary[summary.length - 1];
      row[key] = last.ok ? last.result : `ERROR: ${last.error?.slice(0, 90)}`;
      return r;
    };
    await step("searchSpaces", (k) => c.call<{ objects: { code: string }[] }>("searchSpaces", [t("space.search.SpaceSearchCriteria"), t("space.fetchoptions.SpaceFetchOptions")], k), (r) => r.objects.map((s) => s.code).filter((s) => s.startsWith("SPIKE")).join(","));
    await step("searchSamples-total", (k) => c.call<{ totalCount: number }>("searchSamples", [t("sample.search.SampleSearchCriteria"), t("sample.fetchoptions.SampleFetchOptions")], k), (r) => r.totalCount);
    await step("get-object-SPIKE_A", (k) => c.call("getSamples", [[objectId(OBJ_ALL)], OBJECT_FO], k), (r) => (Object.keys(r as object).length ? "found" : "absent"));
    await step("get-object-SPIKE_B", (k) => c.call("getSamples", [[objectId(OBJ_B)], OBJECT_FO], k), (r) => (Object.keys(r as object).length ? "found" : "absent"));
    await step("update-object-SPIKE_A", (k) => c.call("updateSamples", [[t("sample.update.SampleUpdate", { sampleId: objectId(OBJ_ALL), properties: { SPIKE_VARCHAR: "plain text" } })]], k));
    await step("update-object-SPIKE_B", (k) => c.call("updateSamples", [[t("sample.update.SampleUpdate", { sampleId: objectId(OBJ_B), properties: {} })]], k));
    for (const [space, proj, coll] of [["SPIKE_A", PROJ_A, COLL_A], ["SPIKE_B", PROJ_B, COLL_B]] as const) {
      const code = `SPIKE_RIGHTS_${name.toUpperCase()}`;
      const created = await step(`create-object-${space}`, (k) =>
        c.call<{ permId: string }[]>("createSamples", [[t("sample.create.SampleCreation", { typeId: typeId("SPIKE_SIMPLE"), code, spaceId: spaceId(space), projectId: projectId(proj), experimentId: collectionId(coll) })]], k),
      );
      const ident = `${proj}/${code}`;
      // Delete as the same user, then clean up as admin (trash + confirm; these objects belong to this script).
      if (created) {
        const del = await step(`delete-own-object-${space}`, (k) => c.call<{ techId: number }>("deleteSamples", [[objectId(ident)], t("sample.delete.SampleDeletionOptions", { reason: REASON })], k));
        const d = del ?? (await admin.call<{ techId: number }>("deleteSamples", [[objectId(ident)], t("sample.delete.SampleDeletionOptions", { reason: REASON })]));
        await admin.call("confirmDeletions", [[t("deletion.id.DeletionTechId", { techId: d.techId })]]);
      }
    }
    await step(
      "getRights",
      (k) =>
        c.call<Record<string, { rights: string[] }>>(
          "getRights",
          [[objectId(OBJ_ALL), objectId(OBJ_B), collectionId(COLL_A), collectionId(COLL_B), projectId(PROJ_A), projectId(PROJ_B), spaceId("SPIKE_A"), spaceId("SPIKE_B")], t("rights.fetchoptions.RightsFetchOptions")],
          k,
        ),
      (r) => Object.fromEntries(Object.entries(r).map(([id, v]) => [id, v.rights.join("+") || "-"])),
    );
  }
  admin.writeCapture({ pkg: "session", name: "_rights" }, rights);
} finally {
  // Delete every PAT created here.
  if (patIds.length) {
    await attempt("pat-delete", (k) => admin.call("deletePersonalAccessTokens", [patIds.map((p) => t("pat.id.PersonalAccessTokenPermId", { permId: p.permId })), t("pat.delete.PersonalAccessTokenDeletionOptions", { reason: REASON })], k));
    const left = await admin.call<Record<string, unknown>>("getPersonalAccessTokens", [patIds.map((p) => t("pat.id.PersonalAccessTokenPermId", { permId: p.permId })), t("pat.fetchoptions.PersonalAccessTokenFetchOptions")]);
    summary.push({ step: "pat-left-after-delete", ok: true, result: Object.keys(left).length });
    if (adminPatHash) {
      const pc = new RpcClient(env);
      pc.useToken(adminPatHash);
      await attempt("pat-after-delete-getSamples", (k) => pc.call("getSamples", [[objectId(OBJ_ALL)], OBJECT_FO], k), (r) => ({ found: Object.keys(r as object).length }));
    }
  }
  admin.writeCapture({ pkg: "session", name: "_summary" }, summary);
  for (const c of Object.values(clients)) await c.logout().catch(() => undefined);
}
for (const s of summary) console.log(admin.mask(`${s.ok ? "ok " : "ERR"} ${s.step}: ${s.ok ? JSON.stringify(s.result ?? "") : s.error}`).slice(0, 300));
