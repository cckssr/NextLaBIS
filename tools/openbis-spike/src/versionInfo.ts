/** Records the openBIS server version into captures/setup/. */
import { RpcClient, loadEnv } from "./rpc.js";

const env = loadEnv();
const client = new RpcClient(env);

await client.login({ pkg: "setup", name: "login" });
if (!/^[\w.@-]+-[0-9]{12,}x[0-9A-F]{16,}$/.test(client.sessionToken)) {
  console.warn("WARNING: session token does not match the masking pattern; check RpcClient.mask");
}
await client.call("getServerInformation", [], { pkg: "setup", name: "getServerInformation" });
await client.call("getSessionInformation", [], { pkg: "setup", name: "getSessionInformation" });

const eln = await fetch(env.url + "/openbis/webapp/eln-lims/version.txt");
client.writeCapture(
  { pkg: "setup", name: "eln-lims-version" },
  { url: "/openbis/webapp/eln-lims/version.txt", httpStatus: eln.status, body: (await eln.text()).trim() },
);

await client.logout();
console.log("captures/setup written");
