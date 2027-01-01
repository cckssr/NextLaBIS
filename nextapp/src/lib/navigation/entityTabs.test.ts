import { describe, expect, it } from "vitest";

import {
  closeTab,
  hrefAfterClosing,
  moveTab,
  neighbourHref,
  openTab,
  parseEntityTabs,
  pinTab,
  restoreTab,
  restoreTabs,
  setTabDraft,
  toTabHref,
  type EntityTab,
} from "./entityTabs";

const tab = (id: string, more: Partial<EntityTab> = {}): EntityTab => ({
  href: `/object/${id}`,
  pinned: true,
  hasDraft: false,
  ...more,
});
const preview = (id: string) => tab(id, { pinned: false });

describe("entity tabs", () => {
  it("has tabs only for entity pages", () => {
    expect(toTabHref("/object/1")).toBe("/object/1");
    expect(toTabHref("/dashboard")).toBeNull();
    expect(openTab([tab("1")], null)).toEqual([tab("1")]);
  });

  it("replaces the tab that is not pinned, in its place", () => {
    expect(openTab([], "/object/1")).toEqual([preview("1")]);
    expect(openTab([preview("1"), tab("2")], "/object/3")).toEqual([
      preview("3"),
      tab("2"),
    ]);
    expect(openTab([tab("1")], "/object/2")).toEqual([tab("1"), preview("2")]);
  });

  it("opens a page only once", () => {
    const tabs = [tab("1"), preview("2")];
    expect(openTab(tabs, "/object/1")).toBe(tabs);
  });

  it("pins a tab with unsaved changes, also after they are saved", () => {
    const changed = setTabDraft([preview("1")], "/object/1", true);
    expect(changed).toEqual([tab("1", { hasDraft: true })]);
    expect(setTabDraft(changed, "/object/1", false)).toEqual([tab("1")]);
    // Closed in the meantime.
    expect(setTabDraft([], "/object/1", true)).toEqual([]);
  });

  it("pins on request", () => {
    expect(pinTab([preview("1")], "/object/1")).toEqual([tab("1")]);
  });

  it("closes a tab, shows its neighbour, and brings it back", () => {
    const tabs = [tab("1"), tab("2"), tab("3")];
    expect(hrefAfterClosing(tabs, "/object/2")).toBe("/object/3");
    expect(hrefAfterClosing(tabs, "/object/3")).toBe("/object/2");
    expect(hrefAfterClosing([tab("1")], "/object/1")).toBe("/dashboard");
    const closed = closeTab(tabs, "/object/2");
    expect(closed).toEqual([tab("1"), tab("3")]);
    expect(restoreTab(closed, tabs[1], 1)).toEqual(tabs);
  });

  it("moves a tab, at most to the ends", () => {
    const tabs = [tab("1"), preview("2"), tab("3")];
    expect(moveTab(tabs, "/object/1", 2)).toEqual([tabs[1], tabs[2], tabs[0]]);
    expect(moveTab(tabs, "/object/3", 0)).toEqual([tabs[2], tabs[0], tabs[1]]);
    expect(moveTab(tabs, "/object/3", 9)).toBe(tabs);
    expect(moveTab(tabs, "/object/1", -1)).toBe(tabs);
    expect(moveTab(tabs, "/object/9", 0)).toBe(tabs);
  });

  it("goes round from the last tab to the first", () => {
    const tabs = [tab("1"), tab("2"), tab("3")];
    expect(neighbourHref(tabs, "/object/1", 1)).toBe("/object/2");
    expect(neighbourHref(tabs, "/object/3", 1)).toBe("/object/1");
    expect(neighbourHref(tabs, "/object/1", -1)).toBe("/object/3");
    // From a page without a tab.
    expect(neighbourHref(tabs, null, 1)).toBe("/object/1");
    expect(neighbourHref(tabs, null, -1)).toBe("/object/3");
    expect(neighbourHref([tab("1")], "/object/1", 1)).toBeNull();
    expect(neighbourHref([], null, 1)).toBeNull();
  });

  it("brings all tabs back, next to one opened since", () => {
    const closed = [tab("1", { hasDraft: true }), preview("2")];
    expect(restoreTabs([preview("3"), preview("2")], closed)).toEqual([
      tab("1", { hasDraft: true }),
      tab("2"),
      preview("3"),
    ]);
  });

  it("reads stored tabs and leaves out everything else", () => {
    expect(
      parseEntityTabs(
        JSON.stringify([
          tab("1", { hasDraft: true }),
          { href: "/object/2" },
          { href: "/dashboard", pinned: true },
          { href: "/object/2", pinned: "yes" },
          null,
          7,
        ]),
      ),
    ).toEqual([tab("1", { hasDraft: true }), preview("2")]);
    for (const json of [null, "", "{", "{}", "3"]) {
      expect(parseEntityTabs(json)).toEqual([]);
    }
  });
});
