/**
 * Where does the time go in the openBIS ELN-LIMS UI: network and server, or JavaScript?
 *
 * Runs actions in headless Chromium and splits the wall time of each one:
 * - `usableMs`: until the element the user waits for is visible; `usableApiMs` / `usableNoRequestMs`: the
 *   part of it with an API request / without any request in flight;
 * - `settledMs`: until the last request ended and the DOM stopped changing;
 * - `apiMs`: time with at least one API request in flight (overlaps counted once), up to settled;
 * - `noRequestMs`: time with no request at all in flight: JavaScript, rendering and timers;
 * - `scriptMs` / `mainThreadMs`: CPU time of scripts / of the whole main thread (Chrome metrics).
 *
 * Needs the data of `npm run api-timing -- --keep`. Changes one property of one of its objects.
 * Result: captures/timing/eln.json.
 *
 *   npm run eln-timing
 *   ELN_RUNS=1 ELN_SHOTS=1 npm run eln-timing   # trial: also a screenshot at the "usable" moment (distorts the times)
 */
import type { CDPSession, Page, Request } from "../../../nextapp/node_modules/playwright";
import { ELN_URL, openEln } from "./elnSession.js";
import { TARGET, errorText } from "./rpc.js";

const RUNS = Number(process.env.ELN_RUNS ?? 5);
const QUIET_MS = 1200;
const LIMIT_MS = 30_000;
const COLLECTION = "/SPIKE_A/SPIKE_PROJ_A/SPIKE_TIMING";
const PROJECT = "/SPIKE_A/SPIKE_PROJ_A";

interface Call { name: string; api: boolean; start: number; end: number; kib: number }
interface Run {
  usableMs: number; usableApiMs: number; usableNoRequestMs: number; settledMs: number; apiMs: number; anyRequestMs: number; noRequestMs: number;
  scriptMs: number; mainThreadMs: number; apiCalls: number; otherRequests: number; apiKib: number;
  calls: { name: string; startMs: number; ms: number; kib: number }[];
}

const SHOTS = Boolean(process.env.ELN_SHOTS);
const shot = (name: string) => `/tmp/eln-timing-${TARGET}-${name.replace(/\W+/g, "-")}.png`;

const s = await openEln({ timezoneId: "Europe/Berlin" });
const t = (type: string, fields: Record<string, unknown> = {}) => ({ "@type": `as.dto.${type}`, ...fields });
/** Runs in the page: remembers when the DOM changed last. */
const observeMutations = () => {
  const w = window as unknown as { __lastMutation: number };
  w.__lastMutation = Date.now();
  new MutationObserver(() => (w.__lastMutation = Date.now())).observe(document, { subtree: true, childList: true, characterData: true });
};
await s.context.addInitScript(observeMutations);

/** Names of the custom service and its function; every other parameter (session token first) is ignored. */
function serviceNames(body: { method?: string; params?: unknown[] }): string[] {
  if (body.method !== "executeCustomASService" && body.method !== "createReportFromAggregationService") return [];
  const names: string[] = [];
  const walk = (v: unknown): void => {
    if (!v || typeof v !== "object") return;
    for (const [k, x] of Object.entries(v)) {
      if (typeof x === "string" && ["permId", "method"].includes(k)) names.push(x);
      else walk(x);
    }
  };
  (body.params ?? []).slice(1).forEach((v) => (typeof v === "string" ? names.push(v) : walk(v)));
  return names;
}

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
      const body = JSON.parse(req.postData() ?? "") as { method?: string; params?: unknown[] };
      if (body.method) name = [body.method, ...serviceNames(body)].join(" ");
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

/** One CDP session per page: the metrics only count while the Performance domain is enabled. */
const cdpSessions = new WeakMap<Page, CDPSession>();
async function cpu(page: Page): Promise<{ script: number; task: number }> {
  let cdp = cdpSessions.get(page);
  if (!cdp) {
    cdp = await page.context().newCDPSession(page);
    await cdp.send("Performance.enable");
    cdpSessions.set(page, cdp);
  }
  const { metrics } = (await cdp.send("Performance.getMetrics")) as { metrics: { name: string; value: number }[] };
  const get = (n: string) => (metrics.find((m) => m.name === n)?.value ?? 0) * 1000;
  return { script: get("ScriptDuration"), task: get("TaskDuration") };
}

/**
 * Waits until a matching element is visible, checked on every frame. Locator.waitFor() checks only every
 * 500 ms after the first tries, which would round the times up.
 */
async function visible(page: Page, selector: string, text = ""): Promise<void> {
  await page.waitForFunction(
    ([sel, pattern]) => [...document.querySelectorAll(sel)].some((e) => e.getClientRects().length > 0 && getComputedStyle(e).visibility === "visible" && new RegExp(pattern).test((e.textContent ?? "").trim())),
    [selector, text],
    { polling: "raf", timeout: LIMIT_MS },
  );
}

/** Waits until no request is in flight and the DOM is quiet, so an action does not start in the work of the previous one. */
async function settle(page: Page): Promise<void> {
  const start = Date.now();
  while (Date.now() - start < LIMIT_MS) {
    const mutated = await page.evaluate(() => (window as unknown as { __lastMutation: number }).__lastMutation);
    if (inFlight <= 0 && Date.now() - Math.max(mutated, start, ...calls.map((x) => x.end)) > 600) return;
    await page.waitForTimeout(50);
  }
}

async function timed(label: string, page: Page, action: () => Promise<unknown>, usable: () => Promise<unknown>): Promise<Run> {
  const before = await cpu(page);
  calls.length = 0;
  inFlight = 0;
  const start = Date.now();
  await action();
  await usable();
  const usableAt = Date.now();
  if (SHOTS) await page.screenshot({ path: shot(`${label}-usable`) });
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
  if (SHOTS) await page.screenshot({ path: shot(label) });
  return {
    usableMs: usableAt - start,
    usableApiMs: covered(api, start, usableAt),
    usableNoRequestMs: Math.round(usableAt - start - covered(calls, start, usableAt)),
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
/** One measured action. A failed one is reported, never retried; it throws so that the actions that build on it are skipped. */
async function step(name: string, action: () => Promise<Run>): Promise<void> {
  const result = (results[name] ??= {});
  try {
    (result.runs ??= []).push(await action());
  } catch (e) {
    result.error = errorText(e).slice(0, 500);
    console.log(`FAILED ${name}: ${result.error}`);
    await s.page.screenshot({ path: shot(`FAILED-${name}`) }).catch(() => undefined);
    throw e;
  }
}
/** Repeats a chain of steps; a failed chain does not stop the next one. */
async function repeat(chain: (i: number) => Promise<void>): Promise<void> {
  for (let i = 0; i < RUNS; i++) await chain(i).catch(() => undefined);
}
function summarize(): void {
  for (const [name, r] of Object.entries(results)) {
    if (!r.runs?.length) continue;
    const runs = r.runs;
    const keys = Object.keys(runs[0]).filter((k) => k !== "calls") as (keyof Omit<Run, "calls">)[];
    r.median = Object.fromEntries(keys.map((k) => [k, median(runs.map((x) => x[k]))])) as Omit<Run, "calls">;
    console.log(`${name} (${runs.length} runs): ${JSON.stringify(r.median)}; usable ${runs.map((x) => x.usableMs).join("/")}`);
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

  // Cold start: a new context, so nothing is cached. Usable = the navigation tree is filled (the page title is visible much earlier)
  await repeat(() =>
    step("start the ELN, empty cache", async () => {
      const context = await s.browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 1600, height: 1000 }, storageState: await s.context.storageState() });
      await context.addInitScript(observeMutations);
      try {
        const page = await context.newPage();
        track(page);
        return await timed("start", page, () => page.goto(ELN_URL, { waitUntil: "commit", timeout: LIMIT_MS }), () => visible(page, "span, a, p", "^Active Spaces$"));
      } finally {
        await context.close();
      }
    }),
  );

  track(s.page);
  s.page.on("dialog", (d) => void d.accept().catch(() => undefined));
  await s.page.goto(ELN_URL, { waitUntil: "networkidle", timeout: LIMIT_MS });
  /** Empty page without open tabs: the 7.1 ELN keeps opened pages in tabs and would only switch to an open one. */
  const home = async () => {
    await settle(s.page);
    const close = s.page.locator("#tabContent [role=tab] svg:visible");
    while (await close.count()) {
      await close.last().click({ timeout: 5000 });
      await s.page.waitForTimeout(100);
    }
    if (TARGET === "20.10") await changeView(s.page, "showBlancPage", null);
    await settle(s.page);
  };
  const editButton = () => s.page.locator("[id^=edit-btn-sample]:visible").first();

  // One chain per run: open, edit, save, history. Every step starts after the previous one has settled
  await repeat(async (i) => {
    await home();
    await step("open an object", () => timed("open-object", s.page, () => changeView(s.page, "showViewSamplePageFromPermId", permId), () => visible(s.page, "[id^=edit-btn-sample]")));
    const field = s.page.locator("input[id^=SPIKE_VARCHAR]:visible").first();
    await step("switch to the edit form", () => timed("edit", s.page, () => editButton().click(), () => visible(s.page, "input[id^=SPIKE_VARCHAR]")));
    await field.fill(`timing ${i}`);
    await step("save one changed property", () => timed("save", s.page, () => s.page.locator("a[id^=save-btn-sample]:visible").first().click(), () => visible(s.page, "[id^=edit-btn-sample]")));
    await step("show the history", async () => {
      await s.page.getByText(/^More/).locator("visible=true").first().click();
      return timed("history", s.page, () => s.page.getByText(/^History$/).locator("visible=true").first().click(), () => visible(s.page, "p, span", "^1-\\d+ of \\d+"));
    });
  });
  // List view: the form view of a collection hides the object table until the user opens it
  await repeat(async () => {
    await home();
    await step("open a collection of 4000 objects", () => timed("collection", s.page, () => changeView(s.page, "showSamplesPage", [COLLECTION, true]), () => visible(s.page, "a[id^=spike_timing_][id$=-column-id]")));
  });
} finally {
  summarize();
  s.client.writeCapture({ pkg: "timing", name: "eln" }, { measuredAt: new Date().toISOString(), runs: RUNS, results });
  await s.browser.close();
  await s.client.logout();
}
