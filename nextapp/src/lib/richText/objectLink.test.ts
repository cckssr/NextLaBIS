import { describe, expect, it } from "vitest";

import {
  elnObjectAddress,
  parseElnObjectAddress,
  toStoredAddress,
} from "./objectLink";
import { toViewHtml } from "./safeHtml";

const PERM_ID = "20240115093015001-5001";
const OPENBIS = "https://openbis.example.org";
const APP = "https://nextlabis.example.org";
const eln = (viewData: string, menu = "null") =>
  `/openbis/webapp/eln-lims/?menuUniqueId=${menu}&viewName=showViewSamplePageFromPermId&viewData=${viewData}`;

describe("parseElnObjectAddress", () => {
  it("reads the address it writes", () => {
    expect(elnObjectAddress(PERM_ID)).toBe(eln(PERM_ID));
    expect(parseElnObjectAddress(elnObjectAddress(PERM_ID))).toBe(PERM_ID);
  });

  it.each([
    ["with an entry of the menu", eln(PERM_ID, "%7B%22type%22:%22X%22%7D")],
    ["in quotes", eln(`%22${PERM_ID}%22`)],
    ["in an object", eln(`{"permIdOrIdentifier":"${PERM_ID}"}`)],
    ["without the slash", eln(PERM_ID).replace("/?", "?")],
    ["with the own server", OPENBIS + eln(PERM_ID)],
  ])("reads an address copied from the ELN %s", (_name, address) => {
    expect(parseElnObjectAddress(address, OPENBIS)).toBe(PERM_ID);
  });

  it.each([
    ["another server", `https://other.example.org${eln(PERM_ID)}`],
    ["another server without a scheme", `//other.example.org${eln(PERM_ID)}`],
    ["a page of another kind", eln(PERM_ID).replace("Sample", "DataSet")],
    ["no permId", eln("../../login")],
    ["another page", "https://example.org/"],
    ["no address", "https://"],
  ])("leaves out %s", (_name, address) => {
    expect(parseElnObjectAddress(address, OPENBIS)).toBeNull();
  });
});

describe("toStoredAddress", () => {
  it("stores the page of an object as its address in the ELN", () => {
    expect(toStoredAddress(`${APP}/object/${PERM_ID}`, APP)).toBe(eln(PERM_ID));
  });

  it.each([
    `${APP}/object/${PERM_ID}/history`,
    `${APP}/collection/${PERM_ID}`,
    `https://other.example.org/object/${PERM_ID}`,
    "/openbis/webapp/eln-lims/?x=1",
  ])("keeps %s", (address) => {
    expect(toStoredAddress(address, APP)).toBe(address);
  });
});

describe("toViewHtml", () => {
  const html = `<p><a target="_blank" href="${OPENBIS}${eln(PERM_ID).replaceAll("&", "&amp;")}">QD</a></p>`;

  it("leads to the page of the object, in the same tab", () => {
    expect(toViewHtml(html, { objectPages: { openbisOrigin: OPENBIS } })).toBe(
      `<p><a href="/object/${PERM_ID}">QD</a></p>`,
    );
  });

  it("keeps the address for a copy", () => {
    expect(toViewHtml(html)).toContain(`${OPENBIS}/openbis/webapp/eln-lims/`);
  });
});
