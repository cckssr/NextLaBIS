import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";

import { fetchObjectPath } from "./fetchObjectPath";

const session = { baseUrl: "https://openbis.test", token: "token" };

const read = (version: string) =>
  JSON.parse(
    readFileSync(
      new URL(
        `../../../recordings/openbis-${version}/object-path-named-1.json`,
        import.meta.url,
      ),
      "utf8",
    ),
  );

/** The path openBIS answers with, as `<kind> <code>`. */
async function load(answer: unknown) {
  vi.stubGlobal("fetch", async () => Response.json(answer));
  const path = await fetchObjectPath(session, "any");
  return path.map(({ kind, code }) => `${kind} ${code}`);
}

const FULL_PATH = [
  "SPACE SPIKE_A",
  "PROJECT SPIKE_PROJ_A",
  "COLLECTION SPIKE_COLL_A",
  "OBJECT SPIKE_NAMED_1",
];

afterEach(() => vi.unstubAllGlobals());

describe.each(["7", "20.10"])("fetchObjectPath, %s", (version) => {
  it("goes from the space down to the object", async () => {
    expect(await load(read(version))).toEqual(FULL_PATH);
  });

  it("reads the name of the object", async () => {
    vi.stubGlobal("fetch", async () => Response.json(read(version)));
    const path = await fetchObjectPath(session, "any");
    expect(path.map(({ name }) => name)).toEqual([
      null,
      null,
      null,
      "First named object",
    ]);
  });

  it("takes the project of the collection if the object has none", async () => {
    const answer = read(version);
    const [object] = Object.values<Record<string, Record<string, unknown>>>(
      answer.result,
    );
    object.experiment.project = object.project;
    Object.assign(object, { project: null });
    expect(await load(answer)).toEqual(FULL_PATH);
  });

  it("leaves out levels the object does not have", async () => {
    const answer = read(version);
    const [object] = Object.values<object>(answer.result);
    Object.assign(object, { space: null, project: null, experiment: null });
    expect(await load(answer)).toEqual(["OBJECT SPIKE_NAMED_1"]);
  });
});

it("is empty for an object that is unknown or not visible", async () => {
  expect(await load({ result: {} })).toEqual([]);
});
