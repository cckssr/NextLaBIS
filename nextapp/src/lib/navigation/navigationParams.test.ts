import { describe, expect, it } from "vitest";

import type { OpenbisPermId } from "@/lib/model/OpenBISModel";
import type { NavigationQuery } from "./model";
import {
  parsePageParams,
  parseQueryParams,
  toPageParams,
  toQueryParams,
} from "./navigationParams";

/** As the route gets it: written into an address and read again. */
const sent = (params: URLSearchParams) => new URLSearchParams(String(params));

const query: NavigationQuery = {
  parent: { kind: "SPACE", permId: "A&B/C" as OpenbisPermId },
  sort: { by: "created", direction: "asc" },
  text: "50 % ? &",
  limit: 14,
};

describe("parameters of the navigation routes", () => {
  it("brings a query over unchanged", () => {
    expect(parseQueryParams(sent(toQueryParams(query)))).toEqual(query);
    const spaces = { ...query, parent: null, text: "" };
    expect(parseQueryParams(sent(toQueryParams(spaces)))).toEqual(spaces);
  });

  it.each([
    ["sort", "size"],
    ["direction", "up"],
    ["limit", "0"],
    ["limit", "1.5"],
    ["limit", "all"],
    ["parent", "/dashboard"],
  ])("rejects %s=%s", (name, value) => {
    const params = toQueryParams(query);
    params.set(name, value);
    expect(parseQueryParams(params)).toBeNull();
  });

  it("brings pages over in their order", () => {
    const pages = [
      { kind: "OBJECT" as const, id: "2026-1" },
      { kind: "SPACE" as const, id: "LAB" },
    ];
    expect(parsePageParams(sent(toPageParams(pages)))).toEqual(pages);
  });

  it("rejects no page and unknown ones", () => {
    expect(parsePageParams(new URLSearchParams())).toBeNull();
    expect(
      parsePageParams(new URLSearchParams("page=/space/A&page=/search")),
    ).toBeNull();
  });
});
