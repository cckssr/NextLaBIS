import { describe, expect, it } from "vitest";

import { parseQuery } from "@/lib/search/advanced/queryText";
import { resolveQuery } from "@/lib/search/advanced/resolveQuery";
import { toQueryCriteria } from "./advancedCriteria";

interface Criteria {
  "@type": string;
  criteria?: Criteria[];
  negated?: boolean;
}

function criteriaOf(where: string): Criteria {
  const { query: tree } = parseQuery(where);
  const { query } = resolveQuery("OBJECT", tree ?? expect.fail(where), {
    options: {
      types: { OBJECT: [], COLLECTION: [], DATASET: [] },
      places: [],
      tags: [],
      persons: [],
    },
    propertyTypes: [
      { code: "FLAG", label: "Flag", dataType: "BOOLEAN" },
      { code: "TEXT", label: "Text", dataType: "VARCHAR" },
    ],
    timeZone: "UTC",
    now: new Date("2026-03-01T12:00:00Z"),
    userId: "me",
  });
  return toQueryCriteria(
    "OBJECT",
    query ?? expect.fail(where),
    "UTC",
  ) as Criteria;
}

const negatedIn = (search: Criteria): Criteria[] => [
  ...(search.negated ? [search] : []),
  ...(search.criteria ?? []).flatMap(negatedIn),
];

describe("the criteria of an advanced search", () => {
  /** openBIS ignores the sign for any other, and finds the opposite. */
  it.each([
    ["code is not A", 1],
    ["code not in (A, B)", 2],
    ["any not contains a", 6],
    ["p.FLAG is empty", 2],
    ["not (code is A or p.FLAG is empty)", 1],
    ["not (code is A and (code is B or code is not C))", 2],
    ["collection is not empty", 1],
    ["collection () and code is A", 1],
    ["parent (not (code is A or p.TEXT is empty))", 1],
  ])(
    "%s: only searches without others in them are negated",
    (where, number) => {
      const negated = negatedIn(criteriaOf(where));
      expect(negated).toHaveLength(number);
      for (const { criteria = [] } of negated)
        for (const { "@type": type } of criteria)
          expect(type).not.toMatch(/Sample(Parents|Children)?SearchCriteria$/);
    },
  );
});
