/**
 * Opens the ELN in headless Chromium with an API session (no password typed into the UI).
 * Shared by the ELN capture scripts.
 */
import type { Browser, BrowserContext, Page } from "../../../nextapp/node_modules/playwright";
import playwright from "../../../nextapp/node_modules/playwright/index.js";

const { chromium } = playwright;
import { RpcClient, TARGET, loadEnv } from "./rpc.js";

/** 7.1 behind the ingress (HTTPS, 8443); 20.10 has no ingress and serves the ELN on the AS port (HTTP, 18080). */
export const ELN_ORIGIN = process.env.OPENBIS_ELN_ORIGIN ?? (TARGET === "20.10" ? "http://localhost:18080" : "https://local.openbis.ch:8443");
export const ELN_URL = `${ELN_ORIGIN}/openbis/webapp/eln-lims/`;

export interface ElnSession {
  client: RpcClient;
  browser: Browser;
  context: BrowserContext;
  page: Page;
}

export interface OpenElnOptions {
  /** Browser time zone (e.g. "Europe/Berlin"); default: the zone of this machine. */
  timezoneId?: string;
}

export async function openEln(options: OpenElnOptions = {}): Promise<ElnSession> {
  const client = new RpcClient(loadEnv());
  await client.login();
  const browser = await chromium.launch();
  const context = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 1600, height: 1000 }, timezoneId: options.timezoneId });
  // The openBIS web UIs keep the session token in the "openbis" cookie.
  await context.addCookies([{ name: "openbis", value: client.sessionToken, domain: new URL(ELN_ORIGIN).hostname, path: "/", secure: ELN_ORIGIN.startsWith("https:") }]);
  const page = await context.newPage();
  return { client, browser, context, page };
}
