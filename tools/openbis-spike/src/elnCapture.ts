/**
 * AP4: what does the ELN send when one property is edited?
 *
 * Opens SPIKE_OBJ_ALL in the ELN (headless Chromium, API session via cookie), changes SPIKE_VARCHAR,
 * saves, and records every JSON-RPC request sent during the save to captures/eln/. Afterwards the
 * value is restored through the API.
 *
 * Also records the object before and after the save (every property, parents, children,
 * modification date) and lists every value that changed although only SPIKE_VARCHAR was edited,
 * and how the ELN shows SPIKE_TIMESTAMP (view page and edit form) with the browser in
 * Europe/Berlin (ELN_TZ overrides) → edit-before-after.json. Every changed property is restored.
 *
 *   npm run eln-capture [permId]
 */
import type { Request } from "../../../nextapp/node_modules/playwright";
import { CAPTURES_DIR, TARGET } from "./rpc.js";
import { ELN_URL, openEln } from "./elnSession.js";

// SPIKE_OBJ_ALL of the seed on each instance.
const PERMID = process.argv[2] ?? (TARGET === "20.10" ? "20261223234045897-45" : "20261223214011437-110");
const NEW_VALUE = "edited in ELN";
const TIMEZONE = process.env.ELN_TZ ?? "Europe/Berlin";
// ELN_TOUCH_TIMESTAMP=1: also retype the value the form shows in SPIKE_TIMESTAMP (as a user who
// opens the date picker and confirms it would) → captures *-touch-timestamp.json.
const TOUCH_TIMESTAMP = process.env.ELN_TOUCH_TIMESTAMP === "1";
const SUFFIX = TOUCH_TIMESTAMP ? "-touch-timestamp" : "";
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

const s = await openEln({ timezoneId: TIMEZONE });
const t = (type: string, fields: Record<string, unknown> = {}) => ({ "@type": `as.dto.${type}`, ...fields });
const recorded: { url: string; method?: string; body: unknown; status?: number; response?: unknown }[] = [];
let recording = false;

s.page.on("requestfinished", async (req: Request) => {
  if (!recording || req.method() !== "POST") return;
  const url = new URL(req.url());
  let body: unknown = req.postData();
  try {
    body = JSON.parse(String(body));
  } catch {
    /* keep text */
  }
  const res = await req.response();
  let response: unknown = null;
  try {
    response = await res?.json();
  } catch {
    response = (await res?.text())?.slice(0, 2000);
  }
  recorded.push({ url: url.pathname, method: (body as { method?: string })?.method, body, status: res?.status(), response });
});

interface Snapshot {
  modificationDate: number;
  properties: Record<string, string>;
  parents: string[];
  children: string[];
}
const snapshot = async (): Promise<Snapshot> => {
  const r = await s.client.call<Record<string, { modificationDate: number; properties: Record<string, string>; parents: { permId: { permId: string } }[]; children: { permId: { permId: string } }[] }>>("getSamples", [
    [t("sample.id.SamplePermId", { permId: PERMID })],
    t("sample.fetchoptions.SampleFetchOptions", { properties: t("property.fetchoptions.PropertyFetchOptions"), parents: t("sample.fetchoptions.SampleFetchOptions"), children: t("sample.fetchoptions.SampleFetchOptions") }),
  ]);
  const o = Object.values(r)[0];
  return { modificationDate: o.modificationDate, properties: o.properties, parents: o.parents.map((p) => p.permId.permId), children: o.children.map((c) => c.permId.permId) };
};
const before = await snapshot();
const display: Record<string, unknown> = { timezoneId: TIMEZONE, serverValue: before.properties.SPIKE_TIMESTAMP };

try {
  await s.page.goto(`${ELN_URL}?menuUniqueId=null&viewName=showViewSamplePageFromPermId&viewData=${PERMID}`, { waitUntil: "networkidle", timeout: 60000 });
  const edit = s.page.locator("[id^=edit-btn-sample]").first();
  await edit.waitFor({ timeout: 90000 });
  await s.page.waitForTimeout(2000);
  // Lines of the view page that show a date (the TIMESTAMP and DATE properties, registration dates).
  display.viewPage = (await s.page.locator("body").innerText()).split("\n").filter((l) => /\d{4}-\d{2}-\d{2}/.test(l)).slice(0, 20);
  await edit.click();
  const field = s.page.locator("input[id^=SPIKE_VARCHAR]").first();
  await field.waitFor({ timeout: 60000 });
  await s.page.waitForTimeout(2000);
  display.editForm = await s.page.locator('input[id^=SPIKE_TIMESTAMP], input[id^=SPIKE_DATE]').evaluateAll((els) => els.map((e) => `${e.id}=${(e as HTMLInputElement).value}`));
  await field.fill(NEW_VALUE);
  if (TOUCH_TIMESTAMP) {
    const ts = s.page.locator("input[id^=SPIKE_TIMESTAMP]").first();
    const shown = await ts.inputValue();
    await ts.fill("");
    await ts.pressSequentially(shown);
    await ts.press("Enter");
    await field.click();
    display.touchedTo = await ts.inputValue();
  }
  recording = true;
  await s.page.locator("a[id^=save-btn-sample]").first().click();
  await s.page.locator("[id^=edit-btn-sample]").first().waitFor({ timeout: 60000 });
  await s.page.waitForTimeout(3000);
  recording = false;
  await s.page.screenshot({ path: `${CAPTURES_DIR}/eln/after-save${SUFFIX}.png` });

  const updates = recorded.filter((r) => JSON.stringify(r.body).includes("updateSamples") || JSON.stringify(r.body).includes("UpdateSamplesOperation"));
  s.client.writeCapture({ pkg: "eln", name: `save-requests${SUFFIX}` }, recorded);
  console.log(`requests during save: ${recorded.length} (${recorded.map((r) => r.method ?? r.url).join(", ")}); with updateSamples: ${updates.length}`);

  const after = await snapshot();
  const keys = [...new Set([...Object.keys(before.properties), ...Object.keys(after.properties)])].sort();
  const changed = keys.filter((k) => !same(before.properties[k], after.properties[k])).map((k) => ({ property: k, before: before.properties[k] ?? null, after: after.properties[k] ?? null }));
  s.client.writeCapture({ pkg: "eln", name: `edit-before-after${SUFFIX}` }, {
    edited: { SPIKE_VARCHAR: NEW_VALUE },
    changed,
    parentsChanged: !same(before.parents, after.parents),
    childrenChanged: !same(before.children, after.children),
    modificationDate: { before: before.modificationDate, after: after.modificationDate },
    timestampDisplay: display,
    before,
    after,
  });
  console.log(`changed properties: ${changed.map((c) => c.property).join(", ")}; timestamp display: ${JSON.stringify(display)}`);
} finally {
  // Restore every property the save changed (the seeded values), SPIKE_VARCHAR at least.
  const now = await snapshot();
  const restore: Record<string, unknown> = { SPIKE_VARCHAR: before.properties.SPIKE_VARCHAR ?? "plain text" };
  for (const [k, v] of Object.entries(before.properties)) if (!same(now.properties[k], v) && k !== "SPIKE_DYNAMIC") restore[k] = v;
  for (const k of Object.keys(now.properties)) if (!(k in before.properties)) restore[k] = null;
  await s.client.call("updateSamples", [[t("sample.update.SampleUpdate", { sampleId: t("sample.id.SamplePermId", { permId: PERMID }), properties: restore })]]);
  console.log(`restored: ${Object.keys(restore).join(", ")}`);
  await s.browser.close();
  await s.client.logout();
}
