/**
 * AP8: what does the ELN send when it creates objects and a collection?
 *
 * Headless Chromium with an API session cookie (no password typed). On the project page of
 * /SPIKE_A/SPIKE_PROJ_A the script creates (1) an Entry, (2) an Experimental Step and (3) a
 * Default Experiment collection with the ELN's default values, records every JSON-RPC POST of
 * each flow to captures/eln/create-<flow>.json and deletes the created entities afterwards
 * (trash + confirm; they belong to this script).
 *
 *   npm run eln-create
 */
import type { Page, Request } from "../../../nextapp/node_modules/playwright";
import { ELN_URL, openEln } from "./elnSession.js";

const PROJECT = "/SPIKE_A/SPIKE_PROJ_A";
const s = await openEln();
const t = (type: string, fields: Record<string, unknown> = {}) => ({ "@type": `as.dto.${type}`, ...fields });

interface Recorded {
  url: string;
  method?: string;
  body: unknown;
  status?: number;
  response?: unknown;
}
let recorded: Recorded[] = [];
let recording = false;
const pending: Promise<void>[] = [];

s.page.on("requestfinished", (req: Request) => {
  if (!recording || req.method() !== "POST") return;
  pending.push(
    (async () => {
      let body: unknown = req.postData();
      try {
        body = JSON.parse(String(body));
      } catch {
        /* form data or text */
      }
      const res = await req.response();
      let response: unknown = null;
      try {
        response = await res?.json();
      } catch {
        response = (await res?.text().catch(() => ""))?.slice(0, 2000);
      }
      recorded.push({ url: new URL(req.url()).pathname, method: (body as { method?: string })?.method, body, status: res?.status(), response });
    })(),
  );
});

async function openProject(page: Page): Promise<void> {
  await page.goto(`${ELN_URL}?menuUniqueId=null&viewName=showProjectPageFromIdentifier&viewData=${PROJECT}`, { waitUntil: "networkidle", timeout: 60000 });
  await page.locator("[id^=create-entry-btn]").first().waitFor({ timeout: 60000 });
}

async function flow(name: string, open: (page: Page) => Promise<void>, savePrefix: string): Promise<Recorded[]> {
  await openProject(s.page);
  recorded = [];
  recording = true;
  await open(s.page);
  const save = s.page.locator(`a[id^=${savePrefix}]`).first();
  await save.waitFor({ timeout: 60000 }).catch(async () => {
    await s.page.screenshot({ path: `captures/eln/create-${name}-no-save.png` });
    const ids = await s.page.locator("a[id*=save]").evaluateAll((els) => els.map((e) => e.id));
    throw new Error(`no save button for ${name}; save-like ids: ${ids.join(",")}`);
  });
  await save.waitFor({ timeout: 60000 });
  await s.page.waitForTimeout(2000);
  await save.click();
  // After saving the ELN shows the view page with an edit button.
  await s.page.locator("[id^=edit-btn]").first().waitFor({ timeout: 60000 }).catch(() => undefined);
  await s.page.waitForTimeout(3000);
  recording = false;
  await Promise.all(pending.splice(0));
  await s.page.screenshot({ path: `captures/eln/create-${name}.png` });
  s.client.writeCapture({ pkg: "eln", name: `create-${name}` }, recorded);
  console.log(`${name}: ${recorded.length} requests: ${recorded.map((r) => r.method ?? r.url).join(", ")}`);
  return recorded;
}

const choose = (value: string) => async (page: Page) => {
  await page.locator("[id^=create-collection-btn]").first().click();
  await page.locator("select#sampleCollectionTypeDropdown").selectOption(value);
};

const created: { samples: string[]; experiments: string[] } = { samples: [], experiments: [] };
const collect = (rs: Recorded[]) => {
  for (const r of rs) {
    const str = JSON.stringify(r.response ?? "");
    for (const m of str.matchAll(/"@type":"as\.dto\.sample\.id\.SamplePermId","@id":\d+,"permId":"([^"]+)"/g)) if (/createSamples|executeOperations/.test(r.method ?? "")) created.samples.push(m[1]);
    for (const m of str.matchAll(/"@type":"as\.dto\.experiment\.id\.ExperimentPermId","@id":\d+,"permId":"([^"]+)"/g)) if (/createExperiments|executeOperations/.test(r.method ?? "")) created.experiments.push(m[1]);
  }
};

try {
  collect(await flow("entry", async (page) => page.locator("[id^=create-entry-btn]").first().click(), "save-btn-sample"));
  collect(await flow("experimental-step", choose("OBJECT,EXPERIMENTAL_STEP"), "save-btn-sample"));
  collect(
    await flow(
      "collection",
      async (page) => {
        await choose("COLLECTION,DEFAULT_EXPERIMENT")(page);
        const nameField = page.locator("input[id^=NAME]").first();
        await nameField.waitFor({ timeout: 60000 });
        await nameField.fill("Spike ELN collection");
      },
      "save-collection-btn",
    ),
  );
} finally {
  // The ELN creates collections through the V1 aggregation service; find them by its code scheme.
  const extra = await s.client.call<{ objects: { permId: { permId: string } }[] }>("searchExperiments", [
    t("experiment.search.ExperimentSearchCriteria", { criteria: [t("common.search.CodeSearchCriteria", { fieldName: "code", fieldType: "ATTRIBUTE", fieldValue: t("common.search.StringStartsWithValue", { value: "SPIKE_PROJ_A_EXP_" }) })] }),
    t("experiment.fetchoptions.ExperimentFetchOptions"),
  ]);
  created.experiments.push(...extra.objects.map((o) => o.permId.permId));
  const samples = [...new Set(created.samples)];
  const experiments = [...new Set(created.experiments)];
  console.log(`created by the ELN: ${samples.length} objects, ${experiments.length} collections`);
  if (samples.length) {
    const d = await s.client.call<{ techId: number } | null>("deleteSamples", [samples.map((permId) => t("sample.id.SamplePermId", { permId })), t("sample.delete.SampleDeletionOptions", { reason: "API spike AP8 ELN create test" })]);
    if (d) await s.client.call("confirmDeletions", [[t("deletion.id.DeletionTechId", { techId: d.techId })]]);
  }
  if (experiments.length) {
    const d = await s.client.call<{ techId: number } | null>("deleteExperiments", [experiments.map((permId) => t("experiment.id.ExperimentPermId", { permId })), t("experiment.delete.ExperimentDeletionOptions", { reason: "API spike AP8 ELN create test" })]);
    if (d) await s.client.call("confirmDeletions", [[t("deletion.id.DeletionTechId", { techId: d.techId })]]);
  }
  s.client.writeCapture({ pkg: "eln", name: "create-cleanup" }, { samples, experiments });
  await s.browser.close();
  await s.client.logout();
}
