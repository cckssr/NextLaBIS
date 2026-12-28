import { describe, expect, it } from "vitest";

import type { ObjectSearchQuery } from "./model";
import { parseSearchParams, toSearchParams } from "./objectRequests";

describe("parseSearchParams", () => {
  it("reads what the browser sends", () => {
    const queries: ObjectSearchQuery[] = [
      { text: "" },
      { text: "zinc & oleate", objectTypeCode: "PRECURSOR_SOLUTION" },
      { text: "QD", relation: "children" },
    ];
    for (const query of queries)
      expect(parseSearchParams(toSearchParams(query))).toEqual(query);
  });

  it("refuses an unknown relation", () => {
    const params = new URLSearchParams({ text: "", relation: "siblings" });
    expect(parseSearchParams(params)).toBeNull();
  });
});
