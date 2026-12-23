/**
 * AP6: which tokens does the ELN accept in its "openbis" cookie?
 *
 * Loads the ELN start page in headless Chromium with (a) a session token from an API login,
 * (b) a personal access token hash, (c) an invalid token, and reports whether the ELN shows a
 * logged-in user. The PAT is valid for one hour and deleted at the end.
 *
 *   npm run eln-token-check
 */
import playwright from "../../../nextapp/node_modules/playwright/index.js";
import { ELN_ORIGIN, ELN_URL } from "./elnSession.js";
import { RpcClient, loadEnv } from "./rpc.js";

const { chromium } = playwright;
const t = (type: string, fields: Record<string, unknown> = {}) => ({ "@type": `as.dto.${type}`, ...fields });
const admin = new RpcClient(loadEnv());
await admin.login();
const browser = await chromium.launch();
const results: Record<string, unknown> = {};
let patId: { permId: string } | undefined;

async function probe(label: string, token: string): Promise<void> {
  const context = await browser.newContext({ ignoreHTTPSErrors: true });
  await context.addCookies([{ name: "openbis", value: token, domain: new URL(ELN_ORIGIN).hostname, path: "/", secure: true }]);
  const page = await context.newPage();
  const tokensSent = new Set<string>();
  page.on("request", (req) => {
    if (req.method() !== "POST") return;
    const body = req.postData();
    if (body?.includes("jsonrpc")) {
      try {
        const first = (JSON.parse(body) as { params?: unknown[] }).params?.[0];
        if (typeof first === "string") tokensSent.add(first === token ? "same-as-cookie" : first.startsWith("$pat-") ? "other-pat" : "other");
      } catch {
        /* not JSON */
      }
    }
  });
  await page.goto(ELN_URL, { waitUntil: "networkidle", timeout: 60000 });
  // Logged in: the main menu appears. Not logged in: the login form appears.
  // The login form is in the DOM (behind a spinner) while the ELN checks the cookie, so wait for
  // the menu first and look at the login form only if the menu never appears.
  const menu = await page.locator("#lab_notebook-show-hide-menu-id").first().waitFor({ state: "attached", timeout: 45000 }).then(() => true, () => false);
  const outcome = menu ? "menu" : (await page.locator("input[type=password]").first().isVisible()) ? "login" : "unknown";
  await page.screenshot({ path: `captures/eln/token-check-${label}.png` });
  const loggedIn = outcome === "menu";
  const loginForm = outcome === "login";
  results[label] = { loggedIn, loginFormShown: loginForm, tokensSentByEln: [...tokensSent] };
  await context.close();
}

try {
  await probe("api-session-token", admin.sessionToken);
  const created = await admin.call<{ permId: string }[]>("createPersonalAccessTokens", [[t("pat.create.PersonalAccessTokenCreation", { sessionName: "spike-eln-check", validFromDate: Date.now(), validToDate: Date.now() + 3600_000 })]]);
  patId = created[0];
  RpcClient.extraSecrets.add(patId.permId);
  const pats = await admin.call<Record<string, { hash: string }>>("getPersonalAccessTokens", [[t("pat.id.PersonalAccessTokenPermId", { permId: patId.permId })], t("pat.fetchoptions.PersonalAccessTokenFetchOptions")]);
  const hash = Object.values(pats)[0].hash;
  RpcClient.extraSecrets.add(hash);
  await probe("personal-access-token", hash);
  await probe("invalid-token", "admin-260101000000000x0123456789ABCDEF0123456789ABCDEF");
} finally {
  if (patId) await admin.call("deletePersonalAccessTokens", [[t("pat.id.PersonalAccessTokenPermId", { permId: patId.permId })], t("pat.delete.PersonalAccessTokenDeletionOptions", { reason: "API spike AP6" })]);
  admin.writeCapture({ pkg: "eln", name: "token-check" }, results);
  await browser.close();
  await admin.logout();
}
console.log(admin.mask(JSON.stringify(results, null, 1)));
