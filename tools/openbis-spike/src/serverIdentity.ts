/**
 * AP6: which values identify this openBIS installation stably (for client-side draft keys)?
 * Reads them as admin and as spike_observer (lowest role) → captures/session/server-identity.json.
 *
 *   npm run server-identity
 */
import { RpcClient, loadEnv, readEnvVar } from "./rpc.js";

const env = loadEnv();
const t = (type: string, fields: Record<string, unknown> = {}) => ({ "@type": `as.dto.${type}`, ...fields });
const result: Record<string, unknown> = {};

for (const [name, pass] of [["admin", env.pass], ["spike_observer", readEnvVar("SPIKE_OBSERVER_PASS")]] as const) {
  const c = new RpcClient(env);
  await c.login(undefined, name, pass);
  const row: Record<string, unknown> = {};
  result[name] = row;
  const info = await c.call<Record<string, string>>("getServerInformation", []);
  row.serverInformation = { "openbis-version": info["openbis-version"], "api-version": info["api-version"], hasServiceProperties: "as-service-properties" in info };
  const persons = await c.call<Record<string, { registrationDate: number }>>("getPersons", [[t("person.id.PersonPermId", { permId: "system" })], t("person.fetchoptions.PersonFetchOptions")]).catch((e) => ({ error: String(e) }));
  row.systemPersonRegistrationDate = "error" in persons ? persons.error : Object.values(persons)[0]?.registrationDate ?? "not visible";
  const stores = await c.call<{ objects: { code: string; downloadUrl: string; registrationDate: number }[] }>("searchDataStores", [t("datastore.search.DataStoreSearchCriteria"), t("datastore.fetchoptions.DataStoreFetchOptions")]).catch((e) => ({ objects: [], error: String(e) }));
  row.dataStores = stores.objects.map((s) => ({ code: s.code, downloadUrl: s.downloadUrl, registrationDate: s.registrationDate }));
  await c.logout();
}
new RpcClient(env).writeCapture({ pkg: "session", name: "server-identity" }, result);
console.log(JSON.stringify(result, null, 1));
