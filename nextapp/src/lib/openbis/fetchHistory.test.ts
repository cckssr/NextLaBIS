import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";

import { buildHistory } from "@/lib/history/buildHistory";
import { DEFAULT_HISTORY_VIEW } from "@/lib/history/historyView";
import { fetchHistory } from "./fetchHistory";

const session = { baseUrl: "https://openbis.test", token: "token" };

/** Answers the next call with a recording and returns the history. */
async function load(version: "7" | "20.10", name: string) {
  const file = `../../../recordings/openbis-${version}/history-${name}.json`;
  const answer = readFileSync(new URL(file, import.meta.url), "utf8");
  vi.stubGlobal("fetch", async () => new Response(answer));
  const history = await fetchHistory(session, "OBJECT", "any");
  if (!history) throw new Error(`${name} has no object`);
  return history;
}

/** The values a property ever had. */
const valuesOf = (
  { entries }: Awaited<ReturnType<typeof load>>,
  code: string,
) =>
  entries.flatMap((entry) =>
    entry.type === "value" && entry.code === code ? [entry.value] : [],
  );

afterEach(() => vi.unstubAllGlobals());

describe.each(["7", "20.10"] as const)("fetchHistory, %s", (version) => {
  it("reads values, links, and who entered them", async () => {
    const stored = await load(version, "object");
    expect(stored).toMatchObject({
      code: "MAIN",
      registrator: { userId: "admin" },
    });
    // openBIS sends the term together with its vocabulary.
    expect(valuesOf(stored, "H_COL").sort()).toEqual(["BLUE", "RED"]);

    const { items, counts } = buildHistory(stored, DEFAULT_HISTORY_VIEW);
    expect(counts).toEqual({
      properties: 8,
      relations: 3,
      moves: 3,
      datasets: 1,
    });
    // The person occurs before, so openBIS sends only a number here.
    expect(new Set(items.map(({ person }) => person?.userId))).toEqual(
      new Set(["admin", "anna", undefined]),
    );
    expect(items.at(-1)).toMatchObject({ isRegistration: true });
  });

  it("reads every type like the properties of an entity", async () => {
    const stored = await load(version, "values");
    expect(valuesOf(stored, "K_BOOL")).toEqual(["true"]);
    expect(valuesOf(stored, "K_TS")).toEqual(["2026-01-02 09:00:00 +0000"]);
    if (version === "7") {
      expect(valuesOf(stored, "K_AINT")).toContainEqual([1, 2]);
      expect(valuesOf(stored, "K_ASTR")).toContainEqual(["x", "y"]);
      expect(valuesOf(stored, "K_MULTI")).toEqual(
        expect.arrayContaining(["a", "b", "c"]),
      );
    } else {
      expect(valuesOf(stored, "K_MAT")).toEqual(["WATER (K_MATT)"]);
    }
  });
});

it("finds nothing if the user may not see the entity", async () => {
  vi.stubGlobal("fetch", async () => new Response('{"result":{}}'));
  expect(await fetchHistory(session, "DATASET", "any")).toBeNull();
});
