import { afterAll, beforeAll, describe, expect, it } from "vitest";

import type { SampleDto, SearchResultDto } from "@/lib/openbis/dto";
import { createDtoReader } from "@/lib/openbis/dtoReader";
import { callOpenbis, dto, type OpenbisSession } from "@/lib/openbis/rpc";
import { searchAllKinds } from "@/lib/openbis/searchAllKinds";
import { ROW } from "@/lib/openbis/fetchOptions";
import { toObjectRow } from "@/lib/openbis/toModel";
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
    expect(Date.now() - started).toBeLessThan(5_000);
  });
});
