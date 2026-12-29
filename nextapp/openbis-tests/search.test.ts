import { afterAll, beforeAll, describe, expect, it } from "vitest";

import type { SampleDto, SearchResultDto } from "@/lib/openbis/dto";
import { createDtoReader } from "@/lib/openbis/dtoReader";
import { callOpenbis, dto, type OpenbisSession } from "@/lib/openbis/rpc";
import { fetchSearchPage } from "@/lib/openbis/fetchSearchPage";
import { searchAllKinds } from "@/lib/openbis/searchAllKinds";
import { ROW } from "@/lib/openbis/fetchOptions";
import { toObjectRow } from "@/lib/openbis/toModel";
import {
  EMPTY_SEARCH,
  SEARCH_KINDS,
  SEARCH_PAGE_SIZE,
  type SearchQuery,
} from "@/lib/search/searchQuery";
import { connect } from "./connection";

let session: OpenbisSession;
let objects: ReturnType<typeof toObjectRow>[];
beforeAll(async () => {
  session = await connect();
  const found = await callOpenbis<SearchResultDto<SampleDto>>(
    session,
    "searchSamples",
    [
      dto("sample.search.SampleSearchCriteria"),
      { ...ROW.OBJECT, from: 0, count: 200 },
    ],
  );
  const reader = createDtoReader(found);
  objects = found.objects.map((ref) => toObjectRow(reader, ref));
});
afterAll(async () => {
  if (session) await callOpenbis(session, "logout");
});

const search = (text: string) => searchAllKinds(session, text);
const searchPage = (patch: Partial<SearchQuery>) =>
  fetchSearchPage(session, { ...EMPTY_SEARCH, ...patch });

it("finds an object by code, permId, identifier, and a part of its code", async ({
  skip,
}) => {
  const object = objects.find(({ code }) => code.length > 6);
  if (!object) return skip("There is no object with a long code");
  const { code, permId, identifier } = object;
  for (const text of [code.toLowerCase(), permId, identifier]) {
    const { hits } = await search(text);
    expect(hits[0]?.code, text).toBe(code);
  }
  const { hits, hasMore } = await search(code.slice(2));
  expect(hasMore || hits.some((hit) => hit.permId === permId)).toBe(true);
});

it("finds an object by the words of its name, in any order", async ({
  skip,
}) => {
  const object = objects.find(({ name }) =>
    /^\p{L}+ \p{L}+ /u.test(name ?? ""),
  );
  if (!object?.name)
    return skip("There is no object with a name of several words");
  const [first, second] = object.name.split(" ");
  const { hits, hasMore } = await search(`${second} ${first}`);
  expect(hits.length).toBeGreaterThan(0);
  expect(hasMore || hits.some((hit) => hit.permId === object.permId)).toBe(
    true,
  );
});

it("finds spaces and projects", async ({ skip }) => {
  const object = objects.find(({ identifier }) => identifier.split("/")[3]);
  if (!object) return skip("There is no object in a project");
  const [, space, project] = object.identifier.split("/");
  const inSpace = await search(space);
  expect(inSpace.hits[0]).toMatchObject({ kind: "SPACE", code: space });
  const inProject = await search(`/${space}/${project}`);
  expect(inProject.hits[0]).toMatchObject({ kind: "PROJECT", code: project });
});

/** What a user types is data: it changes no query and causes no error. */
describe("a text with special characters", () => {
  it.for([
    "x'; SELECT pg_sleep(9); --",
    "zz' OR '1'='1",
    'zz") UNION SELECT 1 --',
    "zz$$;DROP TABLE samples;$$",
    "zz\\ zz\\' \\",
    "zz & | ! :* <-> (zz",
    "zz%_?*",
    "zz\u0000 \u{1F9EA}",
  ])("%j finds nothing", async (text) => {
    const started = Date.now();
    expect(await search(text)).toEqual({ hits: [], hasMore: false });
    const { counts } = await searchPage({ text });
    expect(Math.max(...Object.values(counts))).toBe(0);
    expect(Date.now() - started).toBeLessThan(9_000);
  });
});

describe("the search page", () => {
  it("has what the quick search finds", async ({ skip }) => {
    const { hits } = await search(objects[0]?.code ?? "");
    if (hits.length === 0) return skip("There is no object");
    for (const { kind, permId, code } of hits) {
      const { rows, counts } = await searchPage({ text: code, kind });
      expect(counts[kind]).toBeGreaterThan(0);
      if (counts[kind] <= SEARCH_PAGE_SIZE)
        expect(rows.map((row) => row.permId)).toContain(permId);
    }
  });

  it("has pages without gaps or repetitions, in every order", async ({
    skip,
  }) => {
    // Many entities have the same type, and many the same date.
    const text = "00";
    const { counts } = await searchPage({ text });
    if (counts.OBJECT <= SEARCH_PAGE_SIZE) return skip("There are few objects");
    for (const field of ["code", "type", "modified"] as const) {
      const pages = await Promise.all(
        [1, 2, 3].map((page) =>
          searchPage({
            text,
            kind: "OBJECT",
            page,
            sort: { field, descending: true },
          }),
        ),
      );
      const ids = pages.flatMap(({ rows }) => rows.map((row) => row.permId));
      expect(new Set(ids).size, field).toBe(
        Math.min(counts.OBJECT, 3 * SEARCH_PAGE_SIZE),
      );
    }
  });

  it("sorts every kind by every field", async () => {
    for (const kind of SEARCH_KINDS)
      for (const field of ["code", "type", "modified"] as const) {
        const { rows, counts } = await searchPage({
          // A letter pair of the codes openBIS creates itself.
          text: "de",
          kind,
          sort: { field, descending: false },
        });
        expect(rows.length).toBe(Math.min(counts[kind], SEARCH_PAGE_SIZE));
        if (field !== "modified") continue;
        const times = rows.map((row) => row.modificationDate.getTime());
        expect(times).toEqual(times.toSorted((a, b) => a - b));
      }
  });
});
