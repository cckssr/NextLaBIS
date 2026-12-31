import { describe, expect, it } from "vitest";

import { getSearchPageDataMock } from "../mockProvider";
import {
  EMPTY_SEARCH,
  parseSearchQuery,
  type SearchFilter,
  type SearchQuery,
} from "../searchQuery";
import { advancedSearchHref, toAdvanced, toSimple } from "./convertQuery";
import { ADVANCED_EXAMPLES } from "./examples";

const P = "p.QUANTUM_DOT_SAMPLE.";
const query = (patch: Partial<SearchQuery>): SearchQuery => ({
  ...EMPTY_SEARCH,
  kind: "OBJECT",
  ...patch,
});
const filters = (values: Record<string, string>): SearchFilter[] =>
  Object.entries(values).map(([id, value]) => ({ id, value }));
const idsOf = (search: SearchQuery) =>
  getSearchPageDataMock(search).result?.rows.map(({ permId }) => permId);

describe("a simple search as an advanced one, and back", () => {
  it.each<Partial<SearchQuery>>([
    { text: "qd dots" },
    { text: '"quantum dot" qd' },
    { filters: filters({ tag: "a,b", created: "2020-01-01.." }) },
    {
      filters: filters({ tag: "!a", modified: "..2026-01-01", by: "john.doe" }),
    },
    { text: "qd", filters: filters({ created: "2024-01-01..2024-12-31" }) },
    {
      filters: filters({
        type: "QUANTUM_DOT_SAMPLE",
        [`${P}PARTICLE_SIZE_NM`]: "2..6",
        [`${P}SAMPLE_NAME`]: "qd",
        [`${P}IS_VALIDATED`]: "!true",
      }),
    },
    { filters: filters({ "parent.text": "001" }) },
    {
      filters: filters({
        "parent.type": "QUANTUM_DOT_SAMPLE",
        [`parent.${P}PARTICLE_SIZE_NM`]: "4..",
        "child.text": "QD",
      }),
    },
    { kind: "DATASET", filters: filters({ "object.text": "QD_B1" }) },
  ])("%j", (patch) => {
    const simple = query(patch);
    const data = getSearchPageDataMock(simple);
    expect(data.problems).toEqual([]);
    const advanced = { ...toAdvanced(simple, data.fields), page: 1 };
    // The same results
    expect(idsOf(advanced)).toEqual(idsOf(simple));
    const { advanced: form } = getSearchPageDataMock(advanced);
    expect(
      form && { ...toSimple(advanced, form.tree, form.fields), page: 1 },
    ).toEqual(simple);
  });

  it.each([
    "code is A",
    "any contains a or any contains b",
    "not (any contains qd)",
    "any not contains qd",
    "created last 3 day",
    "name is empty",
    "tag is a and tag is b",
    "parent ()",
    "parent (parent (code is A))",
    "collection (code is A)",
    // The simple search has properties only after a type.
    `${P}PARTICLE_SIZE_NM > 2`,
    `${P}PARTICLE_SIZE_NM >= 2`,
  ])("%s has no simple form", (where) => {
    const advanced = query({ where });
    const { advanced: form } = getSearchPageDataMock(advanced);
    expect(form && toSimple(advanced, form.tree, form.fields)).toBeNull();
  });

  it("takes the words of the quick search along", () => {
    const { searchParams } = new URL(
      advancedSearchHref('cdse "quantum dot"'),
      "http://localhost",
    );
    expect(parseSearchQuery(Object.fromEntries(searchParams))).toMatchObject({
      kind: "OBJECT",
      where: 'any contains cdse and any contains "quantum dot"',
    });
  });
});

it.each(ADVANCED_EXAMPLES.flatMap(({ examples }) => examples))(
  "example: $label",
  ({ where }) => {
    const { problems, result } = getSearchPageDataMock(query({ where }));
    expect(problems).toEqual([]);
    expect(result).not.toBeNull();
  },
);
