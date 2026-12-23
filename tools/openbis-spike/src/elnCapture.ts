/**
 * AP4: what does the ELN send when one property is edited?
 *
 * Opens SPIKE_OBJ_ALL in the ELN (headless Chromium, API session via cookie), changes SPIKE_VARCHAR,
 * saves, and records every JSON-RPC request sent during the save to captures/eln/. Afterwards the
 * value is restored through the API.
 *
 *   npm run eln-capture
 */
import type { Request } from "../../../nextapp/node_modules/playwright";
import { ELN_URL, openEln } from "./elnSession.js";

const PERMID = process.argv[2] ?? "20261223214011437-110"; // SPIKE_OBJ_ALL
const NEW_VALUE = "edited in ELN";

const s = await openEln();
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

try {
  await s.page.goto(`${ELN_URL}?menuUniqueId=null&viewName=showViewSamplePageFromPermId&viewData=${PERMID}`, { waitUntil: "networkidle", timeout: 60000 });
  const edit = s.page.locator("[id^=edit-btn-sample]").first();
  await edit.waitFor({ timeout: 90000 });
  await edit.click();
  const field = s.page.locator("input[id^=SPIKE_VARCHAR]").first();
  await field.waitFor({ timeout: 60000 });
  await field.fill(NEW_VALUE);
  recording = true;
  await s.page.locator("a[id^=save-btn-sample]").first().click();
  await s.page.locator("[id^=edit-btn-sample]").first().waitFor({ timeout: 60000 });
  await s.page.waitForTimeout(3000);
  recording = false;
  await s.page.screenshot({ path: "captures/eln/after-save.png" });

  const updates = recorded.filter((r) => JSON.stringify(r.body).includes("updateSamples") || JSON.stringify(r.body).includes("UpdateSamplesOperation"));
  s.client.writeCapture({ pkg: "eln", name: "save-requests" }, recorded);
  console.log(`requests during save: ${recorded.length} (${recorded.map((r) => r.method ?? r.url).join(", ")}); with updateSamples: ${updates.length}`);
} finally {
  // Restore the seeded value.
  await s.client.call("updateSamples", [[t("sample.update.SampleUpdate", { sampleId: t("sample.id.SamplePermId", { permId: PERMID }), properties: { SPIKE_VARCHAR: "plain text" } })]]);
  await s.browser.close();
  await s.client.logout();
}
