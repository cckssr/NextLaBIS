import { afterEach, expect, it, vi } from "vitest";

import { firstPageOf, type EntityListQuery } from "@/lib/entities/entityList";
import { fetchDatasetList, fetchObjectList } from "./fetchEntityList";

const session = { baseUrl: "https://openbis.test", token: "token" };

afterEach(() => vi.unstubAllGlobals());

/** The criteria and fetch options that are sent for this query. */
async function requestFor(query: EntityListQuery) {
  const send = vi.fn<
    (url: string, init: { body: string }) => Promise<Response>
  >(async () => Response.json({ result: { objects: [], totalCount: 0 } }));
  vi.stubGlobal("fetch", send);
  const isObject = query.kind === "OBJECT";
  await (isObject ? fetchObjectList : fetchDatasetList)(session, query);
  const [, criteria, options] = JSON.parse(send.mock.calls[0][1].body).params;
  return { criteria: JSON.stringify(criteria), options };
}

const objectsOf = (kind: "PROJECT" | "COLLECTION") =>
  firstPageOf({ kind: "OBJECT", place: { kind, id: "1" } });

/** The sort fields with a sign for the direction. */
const sortOf = (options: {
  sort: { sortings: { field: string; order: { asc: boolean } }[] };
}) =>
  options.sort.sortings.map(
    ({ field, order }) => (order.asc ? "+" : "-") + field,
  );

it("asks for the first page in the order of registration", async () => {
  const { options } = await requestFor(objectsOf("COLLECTION"));
  expect(options).toMatchObject({ from: 0, count: 100 });
  // The second field keeps equal ones on one page only.
  expect(sortOf(options)).toEqual(["+REGISTRATION_DATE", "+IDENTIFIER"]);
});

it("asks for another page of a sorted list", async () => {
  const { options } = await requestFor({
    kind: "DATASET",
    place: { kind: "COLLECTION", id: "1" },
    text: "",
    sort: { field: "modified", descending: true },
    page: 3,
  });
  expect(options).toMatchObject({ from: 200, count: 100 });
  expect(sortOf(options)).toEqual(["-MODIFICATION_DATE", "+CODE"]);
});

it("searches the collection only where the list shows it", async () => {
  const words = (criteria: string, type: string) =>
    criteria.split(type).length - 1;
  const inProject = await requestFor({ ...objectsOf("PROJECT"), text: "a b" });
  const inCollection = await requestFor({
    ...objectsOf("COLLECTION"),
    text: "a b",
  });
  // One for the marked objects of the project, and one per word.
  expect(words(inProject.criteria, ".ExperimentSearchCriteria")).toBe(3);
  expect(words(inCollection.criteria, ".ExperimentSearchCriteria")).toBe(1);
  expect(words(inCollection.criteria, ".SampleTypeSearchCriteria")).toBe(2);
});
