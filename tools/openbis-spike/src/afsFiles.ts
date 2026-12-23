/**
 * AP9: files of an object via AFS in openBIS 7.1.
 *
 * AFS uses a binary chunk protocol, so the script runs the instance's own JS facade
 * (/openbis/resources/api/v3/afs/server-data-store-facade.js) inside a headless Chromium page on
 * the openBIS origin, with the API session token. It writes a small text file below /spike-dir
 * of SPIKE_OBJ_ALL, lists, reads and previews it, checks whether AS sees it as a dataset, and
 * deletes the file again. Results: captures/afs/_files.json.
 *
 *   npm run afs-files
 */
import playwright from "../../../nextapp/node_modules/playwright/index.js";
import { ELN_ORIGIN } from "./elnSession.js";
import { RpcClient, loadEnv } from "./rpc.js";

const { chromium } = playwright;
const OWNER = "20261223214011437-110"; // SPIKE_OBJ_ALL
const FILE = "/spike-dir/hello-afs.txt";
const t = (type: string, fields: Record<string, unknown> = {}) => ({ "@type": `as.dto.${type}`, ...fields });

const c = new RpcClient(loadEnv());
await c.login();
const browser = await chromium.launch();
const result: Record<string, unknown> = {};
try {
  const context = await browser.newContext({ ignoreHTTPSErrors: true });
  const page = await context.newPage();
  // Any page on the openBIS origin: the facade builds its URLs from window.location.
  await page.goto(`${ELN_ORIGIN}/openbis/resources/api/v3/config.js`);
  await page.setContent("<html><body>afs</body></html>");
  await page.addScriptTag({ url: `${ELN_ORIGIN}/openbis/resources/api/v3/afs/server-data-store-facade.js` });
  // Passed as a string: tsx would otherwise inject its "__name" helper, which the page lacks.
  const IN_PAGE = `async ({ token, owner, file }) => {
    const out = {};
    const afs = new DataStoreServer(null, "/afs-server");
    afs.setSession(token);
    const text = async (r) => (r instanceof Blob ? await r.text() : r instanceof ArrayBuffer || r instanceof Uint8Array ? new TextDecoder().decode(r) : r);
    const step = async (name, fn) => {
      // Some facade methods return { promise, abortFn } instead of a promise.
      try { const v = await fn(); out[name] = { ok: true, result: await text(v && v.promise ? await v.promise : v) }; }
      catch (e) { out[name] = { ok: false, error: String((e && e.message) || e).slice(0, 400) }; }
    };
    const data = new TextEncoder().encode("hello from the API spike\\n");
    await step("list-before", () => afs.list(owner, "/", true));
    await step("write", () => afs.write(owner, file, 0, data));
    await step("list-after-write", () => afs.list(owner, "/spike-dir", false));
    await step("read", () => afs.read(owner, file, 0, data.length));
    await step("write-append-offset", () => afs.write(owner, file, data.length, new TextEncoder().encode("second line\\n")));
    await step("read-all", () => afs.read(owner, file, 0, 1000));
    await step("free-space", () => afs.free(owner, "/"));
    await step("delete-file", () => afs.delete(owner, file, false));
    await step("list-after-delete", () => afs.list(owner, "/spike-dir", false));
    return out;
  }`;
  const steps = await page.evaluate(`(${IN_PAGE})(${JSON.stringify({ token: c.sessionToken, owner: OWNER, file: FILE })})`);
  result.afs = steps;

  // Does AS show the AFS content as a dataset of the object?
  const ds = await c.call<{ totalCount: number; objects: { code: string; kind: string; type: { code: string } }[] }>("searchDataSets", [
    t("dataset.search.DataSetSearchCriteria", { criteria: [t("sample.search.SampleSearchCriteria", { relation: "SAMPLE", criteria: [t("common.search.PermIdSearchCriteria", { fieldName: "perm_id", fieldType: "ATTRIBUTE", fieldValue: t("common.search.StringEqualToValue", { value: OWNER }) })] })] }),
    t("dataset.fetchoptions.DataSetFetchOptions", { type: t("dataset.fetchoptions.DataSetTypeFetchOptions") }),
  ]);
  result.asDataSetsOfObject = { totalCount: ds.totalCount, codes: ds.objects.map((d) => `${d.code} ${d.kind} ${d.type?.code}`) };
  await context.close();
} finally {
  c.writeCapture({ pkg: "afs", name: "_files" }, result);
  await browser.close();
  await c.logout();
}
console.log(c.mask(JSON.stringify(result, null, 1)).slice(0, 6000));
