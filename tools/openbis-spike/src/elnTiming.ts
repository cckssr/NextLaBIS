/**
 * Where does the time go in the openBIS ELN-LIMS UI: network and server, or JavaScript?
 *
 * Runs actions in headless Chromium and splits the wall time of each one:
 * - `usableMs`: until the element the user waits for is visible;
 * - `settledMs`: until the last request ended and the DOM stopped changing;
 * - `apiMs`: time with at least one API request in flight (overlaps counted once), up to settled;
 * - `noRequestMs`: time with no request at all in flight: JavaScript, rendering and timers;
 * - `scriptMs` / `mainThreadMs`: CPU time of scripts / of the whole main thread (Chrome metrics).
 *
 * Needs the data of `npm run api-timing -- --keep`. Changes one property of one of its objects.
 * Result: captures/timing/eln.json.
 *
 *   npm run eln-timing
 */
import type { Page, Request } from "../../../nextapp/node_modules/playwright";
import { ELN_URL, openEln } from "./elnSession.js";
import { errorText } from "./rpc.js";

const RUNS = 5;
const QUIET_MS = 1200;
const LIMIT_MS = 60_000;
const COLLECTION = "/SPIKE_A/SPIKE_PROJ_A/SPIKE_TIMING";
const PROJECT = "/SPIKE_A/SPIKE_PROJ_A";

interface Call { name: string; api: boolean; start: number; end: number; kib: number }
interface Run {
  usableMs: number; settledMs: number; apiMs: number; anyRequestMs: number; noRequestMs: number;
  scriptMs: number; mainThreadMs: number; apiCalls: number; otherRequests: number; apiKib: number;
  calls: { name: string; startMs: number; ms: number; kib: number }[];
}

const s = await openEln({ timezoneId: "Europe/Berlin" });
const t = (type: string, fields: Record<string, unknown> = {}) => ({ "@type": `as.dto.${type}`, ...fields });
/** Runs in the page: remembers when the DOM changed last. */
const observeMutations = () => {
  const w = window as unknown as { __lastMutation: number };
  w.__lastMutation = Date.now();
  new MutationObserver(() => (w.__lastMutation = Date.now())).observe(document, { subtree: true, childList: true, characterData: true });
};
await s.context.addInitScript(observeMutations);

const calls: Call[] = [];
let inFlight = 0;
const track = (page: Page): void => {
  page.on("request", () => void inFlight++);
  page.on("requestfailed", () => void inFlight--);
  page.on("requestfinished", (req: Request) => {
    inFlight--;
    const timing = req.timing();
    const path = new URL(req.url()).pathname;
    const api = /\.json$|datastore_server|afs-server/.test(path) && req.method() === "POST";
    let name = path.split("/").pop() ?? path;
    try {
      const body = JSON.parse(req.postData() ?? "") as { method?: string };
      if (body.method) name = body.method;
    } catch { /* not JSON */ }
    const call: Call = { name, api, start: timing.startTime, end: timing.startTime + Math.max(0, timing.responseEnd), kib: 0 };
    calls.push(call);
    void req.sizes().then((z) => (call.kib = Math.round(z.responseBodySize / 1024))).catch(() => undefined);
  });
};

/** Total length of the union of intervals, clipped to [from, to]. */
function covered(items: Call[], from: number, to: number): number {
  let sum = 0;
  let end = from;
  for (const i of [...items].sort((a, b) => a.start - b.start)) {
    const a = Math.max(i.start, end);
    const b = Math.min(i.end, to);
    if (b > a) { sum += b - a; end = b; }
  }
  return Math.round(sum);
}

async function cpu(page: Page): Promise<{ script: number; task: number }> {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Performance.enable");
  const { metrics } = (await cdp.send("Performance.getMetrics")) as { metrics: { name: string; value: number }[] };
  await cdp.detach();
  const get = (n: string) => (metrics.find((m) => m.name === n)?.value ?? 0) * 1000;
  return { script: get("ScriptDuration"), task: get("TaskDuration") };
}

async function timed(page: Page, action: () => Promise<unknown>, usable: () => Promise<unknown>): Promise<Run> {
  const before = await cpu(page);
  calls.length = 0;
  inFlight = 0;
  const start = Date.now();
  await action();
  await usable();
  const usableAt = Date.now();
  // Settled: no request in flight and no DOM change for QUIET_MS
  let settledAt = usableAt;
  while (Date.now() - start < LIMIT_MS) {
    const mutated = await page.evaluate(() => (window as unknown as { __lastMutation: number }).__lastMutation);
    settledAt = Math.max(usableAt, mutated, ...calls.map((x) => x.end));
    if (inFlight <= 0 && Date.now() - settledAt > QUIET_MS) break;
    await page.waitForTimeout(100);
  }
  const after = await cpu(page);
  const api = calls.filter((x) => x.api);
  const anyRequestMs = covered(calls, start, settledAt);
  return {
    usableMs: usableAt - start,
    settledMs: Math.round(settledAt - start),
    apiMs: covered(api, start, settledAt),
    anyRequestMs,
    noRequestMs: Math.round(settledAt - start - anyRequestMs),
    scriptMs: Math.round(after.script - before.script),
    mainThreadMs: Math.round(after.task - before.task),
    apiCalls: api.length,
    otherRequests: calls.length - api.length,
    apiKib: api.reduce((a, x) => a + x.kib, 0),
    calls: api.map((x) => ({ name: x.name, startMs: Math.round(x.start - start), ms: Math.round(x.end - x.start), kib: x.kib })),
  };
}

const results: Record<string, { median?: Omit<Run, "calls">; runs?: Run[]; error?: string }> = {};
const median = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];
async function scenario(name: string, run: (i: number) => Promise<Run>): Promise<void> {
  try {
    const runs: Run[] = [];
    for (let i = 0; i < RUNS; i++) runs.push(await run(i));
    const keys = Object.keys(runs[0]).filter((k) => k !== "calls") as (keyof Omit<Run, "calls">)[];
    const m = Object.fromEntries(keys.map((k) => [k, median(runs.map((r) => r[k]))])) as Omit<Run, "calls">;
    results[name] = { median: m, runs };
    console.log(`${name}: ${JSON.stringify(m)}`);
  } catch (e) {
    results[name] = { error: errorText(e).slice(0, 500) };
    console.log(`FAILED ${name}: ${errorText(e).slice(0, 400)}`);
    await s.page.screenshot({ path: `/tmp/eln-timing-${name.replace(/\W+/g, "-")}.png` }).catch(() => undefined);
  }
}

type Eln = { mainController: { changeView(view: string, arg: unknown): void } };
const changeView = (page: Page, view: string, arg: unknown) => page.evaluate(([v, a]) => (window as unknown as Eln).mainController.changeView(v as string, a), [view, arg] as [string, unknown]);

try {
  const found = await s.client.call<Record<string, { permId: { permId: string } }>>("getSamples", [
    [t("sample.id.SampleIdentifier", { identifier: `${PROJECT}/SPIKE_TIMING_HISTORY` })],
    t("sample.fetchoptions.SampleFetchOptions"),
  ]);
  const permId = Object.values(found)[0]?.permId.permId;
  if (!permId) throw new Error("SPIKE_TIMING_HISTORY is missing: run `npm run api-timing -- --keep` first");

  // Cold start: a new context, so nothing is cached
  await scenario("start the ELN, empty cache", async () => {
    const context = await s.browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 1600, height: 1000 }, storageState: await s.context.storageState() });
    await context.addInitScript(observeMutations);
    try {
      const page = await context.newPage();
      track(page);
      return await timed(page, () => page.goto(ELN_URL, { waitUntil: "commit", timeout: LIMIT_MS }), () => page.getByText(/Lab Notebook/i).first().waitFor({ timeout: LIMIT_MS }));
    } finally {
      await context.close();
    }
  });

  track(s.page);
  await s.page.goto(ELN_URL, { waitUntil: "networkidle", timeout: LIMIT_MS });
  const home = async () => {
    await changeView(s.page, "showBlancPage", null);
    await s.page.waitForTimeout(1500);
  };
  const editButton = () => s.page.locator("[id^=edit-btn-sample]").first();
  const openObject = () => timed(s.page, () => changeView(s.page, "showViewSamplePageFromPermId", permId), () => editButton().waitFor({ timeout: LIMIT_MS }));

  await scenario("open an object", async () => {
    await home();
    return openObject();
  });
  await scenario("switch to the edit form", async () => {
    await home();
    await openObject();
    return timed(s.page, () => editButton().click(), () => s.page.locator("input[id^=SPIKE_VARCHAR]").first().waitFor({ timeout: LIMIT_MS }));
  });
  await scenario("save one changed property", async (i) => {
    await home();
    await openObject();
    await editButton().click();
    const field = s.page.locator("input[id^=SPIKE_VARCHAR]").first();
    await field.waitFor({ timeout: LIMIT_MS });
    await s.page.waitForTimeout(1500);
    await field.fill(`timing ${i}`);
    return timed(s.page, () => s.page.locator("a[id^=save-btn-sample]").first().click(), () => editButton().waitFor({ timeout: LIMIT_MS }));
  });
  await scenario("show the history", async () => {
    await home();
    await openObject();
    await s.page.getByText(/^More/).first().click();
    return timed(s.page, () => s.page.getByText(/^History$/).first().click(), () => s.page.getByText(/Author|Changes/).first().waitFor({ timeout: LIMIT_MS }));
  });
  await scenario("open a collection of 4000 objects", async () => {
    await home();
    return timed(s.page, () => changeView(s.page, "showExperimentPageFromIdentifier", encodeURIComponent(JSON.stringify([COLLECTION, false]))), () => s.page.getByText("SPIKE_TIMING_0").first().waitFor({ timeout: LIMIT_MS }));
  });
} finally {
  s.client.writeCapture({ pkg: "timing", name: "eln" }, { measuredAt: new Date().toISOString(), runs: RUNS, results });
  await s.browser.close();
  await s.client.logout();
}
