import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";

import { getPropertyCodec } from "@/lib/properties/codecs/codecRegistry";
import { fetchObjectOverview } from "./fetchObjectOverview";

const session = { baseUrl: "https://openbis.test", token: "token" };

/** Answers the next calls with a recording and returns the overview. */
async function load(version: "7" | "20.10", name: string) {
  const file = `../../../recordings/openbis-${version}/object-${name}.json`;
  const answer = readFileSync(new URL(file, import.meta.url), "utf8");
  vi.stubGlobal("fetch", async () => new Response(answer));
  const overview = await fetchObjectOverview(session, "any");
  if (!overview) throw new Error(`${name} has no object`);
  return overview;
}

afterEach(() => vi.unstubAllGlobals());

describe.each(["7", "20.10"] as const)("fetchObjectOverview, %s", (version) => {
  const nameCode = version === "7" ? "NAME" : "$NAME";

  it("reads the object with its relations", async () => {
    const { object, children, components, datasets } = await load(
      version,
      "named-1",
    );
    expect(object).toMatchObject({
      kind: "OBJECT",
      code: "SPIKE_NAMED_1",
      identifier: "/SPIKE_A/SPIKE_PROJ_A/SPIKE_NAMED_1",
      type: { code: "SPIKE_NAMED", description: "With a name" },
      space: { kind: "SPACE", permId: "SPIKE_A" },
      project: { kind: "PROJECT", identifier: "/SPIKE_A/SPIKE_PROJ_A" },
      collection: { kind: "COLLECTION", code: "SPIKE_COLL_A" },
      container: null,
      registrator: { userId: "admin" },
      frozen: false,
    });
    expect(object.registrationDate.getUTCFullYear()).toBe(2026);
    expect(object.properties[nameCode]).toBe("First named object");
    // The child is also a component: openBIS sends only its number there.
    expect(children).toEqual(components);
    expect(children[0]).toMatchObject({
      code: "SPIKE_NAMED_2",
      name: "Second named object",
    });
    expect(datasets[0]).toMatchObject({
      kind: "DATASET",
      datasetKind: "CONTAINER",
      name: "Named dataset",
      object: { permId: object.permId },
    });
  });

  it("tells relations that were not requested from missing ones", async () => {
    const { parents, container } = await load(version, "named-2");
    expect(container).toEqual(parents[0]);
    // The row of a related object requests its collection, not its project.
    expect(parents[0].collection).toMatchObject({ code: "SPIKE_COLL_A" });
    expect(parents[0].project).toBeUndefined();

    const { object } = await load(version, "shared");
    expect(object).toMatchObject({
      space: null,
      project: null,
      collection: null,
      parents: [],
    });
  });

  it("reads assignments with current openBIS terms", async () => {
    const { assignments, referenceObjects } = await load(version, "named-1");
    expect(assignments[0].propertyType).toMatchObject({
      code: nameCode,
      dataType: "VARCHAR",
    });
    expect(assignments[1].propertyType).toMatchObject({
      dataType: "OBJECT",
      objectTypeCode: "SPIKE_SIMPLE",
    });
    // 7 sends a list for this property, 20.10 a single object.
    expect(referenceObjects.map(({ code }) => code)).toEqual([
      "SPIKE_PARENT_1",
    ]);
  });

  it("finds vocabulary terms and scripts", async () => {
    const { assignments } = await load(version, "all");
    const find = (code: string) =>
      assignments.find(({ propertyType }) => propertyType.code === code);
    const terms = find("SPIKE_CONTROLLEDVOCABULARY")?.propertyType
      .vocabularyTerms;
    expect(terms?.map(({ code, official }) => [code, official])).toEqual([
      ["OFFICIAL_1", true],
      ["OFFICIAL_2", true],
      ["UNOFFICIAL_1", false],
    ]);
    // Uses the same vocabulary, which openBIS sends only once.
    expect(
      find("SPIKE_CONTROLLEDVOCABULARY_MULTI")?.propertyType.vocabularyTerms,
    ).toEqual(terms);
    expect(find("SPIKE_DYNAMIC")?.plugin?.type).toBe("DYNAMIC_PROPERTY");
  });

  it("returns values that the codecs can read", async () => {
    for (const name of ["all", "named-1"]) {
      const { object, assignments } = await load(version, name);
      const codes = assignments.map(({ propertyType }) => propertyType.code);
      expect(codes).toEqual(
        expect.arrayContaining(Object.keys(object.properties)),
      );
      for (const { propertyType } of assignments) {
        const raw = object.properties[propertyType.code];
        const codec = getPropertyCodec(propertyType);
        if (raw === undefined || !codec) continue;
        expect(codec.parse(raw), propertyType.code).toMatchObject({ ok: true });
      }
    }
  });
});

describe("fetchObjectOverview", () => {
  it("reads what only openBIS 7 has", async () => {
    const { assignments, object } = await load("7", "all");
    const find = (code: string) =>
      assignments.find(({ propertyType }) => propertyType.code === code);
    expect(find("SPIKE_PATTERN")).toMatchObject({
      pattern: "SP-[0-9]+",
      patternType: "PATTERN",
    });
    expect(find("SPIKE_UNIQUE")?.unique).toBe(true);
    expect(find("SPIKE_VARCHAR_MULTI")?.propertyType.multiValue).toBe(true);
    expect(object.properties.SPIKE_VARCHAR_MULTI).toEqual(["first", "second"]);
  });

  it("reads materials of 20.10", async () => {
    const { object } = await load("20.10", "named-1");
    expect(object.properties.SPIKE_MAT).toBe("WATER (SPIKE_MATERIAL)");
  });

  it("returns null for an object that is unknown or not visible", async () => {
    vi.stubGlobal("fetch", async () => Response.json({ result: {} }));
    expect(await fetchObjectOverview(session, "unknown")).toBeNull();
  });
});
