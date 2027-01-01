import { afterEach, describe, expect, it, vi } from "vitest";

import { createProject, createSpace, createTypedEntity } from "./createEntity";

const session = { baseUrl: "https://openbis.test", token: "token" };

const TAKEN =
  "Insert/Update of sample (code: X) failed because sample with the same code already exists.";

/** The type of an object without properties. */
const TYPE = {
  "@id": 1,
  code: "SOLUTION",
  description: null,
  generatedCodePrefix: "SOL",
  propertyAssignments: [],
};

const PROJECT = {
  "@id": 1,
  permId: { "@id": 2, permId: "1-1" },
  code: "SYNTHESIS",
  space: { "@id": 3, permId: { "@id": 4, permId: "LAB" }, code: "LAB" },
};

/**
 * Stands for openBIS.
 *
 * @param taken Codes that exist; the search finds those in `visible`
 * @param nextNumber What the service of the ELN answers, `null` without an ELN
 * @returns The creations as they were sent
 */
function stubOpenbis({
  taken = [],
  takenText = TAKEN,
  visible = [],
  nextNumber = null,
}: {
  taken?: string[];
  takenText?: string;
  visible?: string[];
  nextNumber?: number | null;
}) {
  const sent: Record<string, unknown>[] = [];
  const answer = (method: string, [, first]: unknown[]) => {
    switch (method) {
      case "getSampleTypes":
        return { result: { SOLUTION: TYPE } };
      case "getProjects":
        return { result: { "1-1": PROJECT } };
      case "executeCustomASService":
        return nextNumber === null
          ? { error: { message: "No service with id" } }
          : { result: nextNumber };
      case "searchSamples":
        return {
          result: {
            objects: visible.map((code, index) => ({ "@id": index + 1, code })),
            totalCount: visible.length,
          },
        };
      default: {
        const [creation] = first as Record<string, unknown>[];
        sent.push(creation);
        return taken.includes(String(creation.code))
          ? { error: { message: takenText } }
          : { result: [{ permId: "9-9" }] };
      }
    }
  };
  vi.stubGlobal("fetch", async (_: string, { body }: { body: string }) => {
    const { method, params } = JSON.parse(body);
    return Response.json(answer(method, params));
  });
  return sent;
}

const create = (creation = {}) =>
  createTypedEntity(session, "OBJECT", {
    typeCode: "SOLUTION",
    placeId: "/project/1-1",
    properties: {},
    ...creation,
  });

afterEach(() => vi.unstubAllGlobals());

describe("createTypedEntity", () => {
  it("counts on from the ELN", async () => {
    const sent = stubOpenbis({ nextNumber: 7 });
    expect(await create()).toEqual({ ok: true, permId: "9-9", code: "SOL7" });
    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({
      spaceId: { permId: "LAB" },
      projectId: { permId: "1-1" },
    });
  });

  it("skips the codes of other types with the same prefix", async () => {
    const visible = ["SOL7", "SOL8", "SOL20260101120000", "SOLVENT"];
    const sent = stubOpenbis({ nextNumber: 7, visible, taken: visible });
    expect(await create()).toMatchObject({ code: "SOL9" });
    expect(sent.map(({ code }) => code)).toEqual(["SOL7", "SOL9"]);
  });

  it("counts by itself without an ELN, past codes in the trash", async () => {
    stubOpenbis({ visible: ["SOL3"], taken: ["SOL3", "SOL4", "SOL5"] });
    expect(await create()).toMatchObject({ code: "SOL6" });
  });

  it("gives up if every code is taken", async () => {
    const taken = Array.from({ length: 50 }, (_, index) => `SOL${index}`);
    const sent = stubOpenbis({ nextNumber: 1, taken });
    expect(await create()).toMatchObject({
      ok: false,
      codeError: expect.stringContaining("Enter one"),
    });
    expect(sent).toHaveLength(10);
  });

  it("does not change a code the user chose", async () => {
    const sent = stubOpenbis({ taken: ["MINE"] });
    expect(await create({ code: "mine" })).toMatchObject({
      ok: false,
      codeError: expect.stringContaining("MINE"),
    });
    expect(sent).toHaveLength(1);
  });

  it("sends nothing without a place", async () => {
    const sent = stubOpenbis({});
    for (const placeId of ["1-1", "/space/LAB", "/object/1-1"])
      expect(await create({ placeId })).toMatchObject({ ok: false });
    expect(sent).toEqual([]);
  });
});

describe("createProject", () => {
  it("needs a code and a space", async () => {
    const sent = stubOpenbis({});
    const placeId = "/space/LAB";
    expect(await createProject(session, { placeId, code: " " })).toEqual({
      ok: false,
      codeError: "Required",
    });
    expect(
      await createProject(session, { placeId: "/project/1-1", code: "A" }),
    ).toMatchObject({ ok: false, formError: expect.any(String) });
    expect(sent).toEqual([]);
    expect(await createProject(session, { placeId, code: "a" })).toEqual({
      ok: true,
      permId: "9-9",
      code: "A",
    });
  });
});

describe("createSpace", () => {
  it("sends the code and the cleaned description", async () => {
    const sent = stubOpenbis({});
    const description = "<p>Lasers</p><script>x</script>";
    expect(
      await createSpace(session, { code: "lab", description }),
    ).toMatchObject({ ok: true, code: "LAB" });
    expect(sent).toMatchObject([{ code: "LAB", description: "<p>Lasers</p>" }]);
  });

  it("says that a code is missing or taken", async () => {
    stubOpenbis({
      taken: ["LAB"],
      takenText:
        "Space already exists in the database and needs to be unique. (Context: [])",
    });
    expect(await createSpace(session, { code: "" })).toEqual({
      ok: false,
      codeError: "Required",
    });
    expect(await createSpace(session, { code: "LAB" })).toEqual({
      ok: false,
      codeError: "There is already a space LAB on this server",
    });
  });
});
