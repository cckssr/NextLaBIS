import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";

import { fetchCollectionOverview } from "./fetchCollectionOverview";
import { fetchDashboardOverview } from "./fetchDashboardOverview";
import { fetchDatasetOverview } from "./fetchDatasetOverview";
import { fetchProjectOverview } from "./fetchProjectOverview";
import { fetchSpaceOverview } from "./fetchSpaceOverview";

const session = { baseUrl: "https://openbis.test", token: "token" };

const codesOf = (rows: { code: string }[]) => rows.map(({ code }) => code);

afterEach(() => vi.unstubAllGlobals());

describe.each(["7", "20.10"])("pages of openBIS %s", (version) => {
  /** Answers the next calls with these recordings, in this order. */
  function answer(...names: string[]) {
    const read = (name: string) =>
      readFileSync(
        new URL(
          `../../../recordings/openbis-${version}/${name}.json`,
          import.meta.url,
        ),
        "utf8",
      );
    vi.stubGlobal("fetch", async () => new Response(read(names.shift()!)));
  }

  it("reads a space with its projects and loose objects", async () => {
    answer("space", "space-objects");
    const overview = await fetchSpaceOverview(session, "any");
    expect(overview?.space).toMatchObject({
      kind: "SPACE",
      permId: "NLB_SPACE_ONE",
      registrator: { userId: "admin" },
      frozenForObjects: false,
    });
    expect(codesOf(overview!.projects)).toContain("QD_CHAR_2024");
    // The page is about this space, so its projects do not repeat it.
    expect(overview!.projects[0].space).toBeUndefined();
    expect(codesOf(overview!.objects.rows)).toEqual(["STORAGE_BOX_7"]);
  });

  it("reads a project with the objects of its overview", async () => {
    answer("project", "project-objects");
    const overview = await fetchProjectOverview(session, "any");
    expect(overview?.project).toMatchObject({
      identifier: "/NLB_SPACE_ONE/QD_CHAR_2024",
      space: { kind: "SPACE", permId: "NLB_SPACE_ONE" },
      // Requested, but nobody leads the project.
      leader: null,
      modifier: { userId: "admin" },
    });
    expect(overview!.collections).toContainEqual(
      expect.objectContaining({
        code: "QD_BATCH_001",
        name: "CdSe/ZnS core-shell series 2024",
      }),
    );
    // One without a collection, and one that is marked.
    expect(codesOf(overview!.objects.rows)).toEqual(
      expect.arrayContaining(["QD_LOOSE_001", "ENTRY1"]),
    );
  });

  it("reads a collection with its objects and all their datasets", async () => {
    answer("collection", "collection-objects", "collection-datasets");
    const overview = await fetchCollectionOverview(session, "any");
    expect(overview?.collection).toMatchObject({
      kind: "COLLECTION",
      code: "QD_BATCH_001",
      project: { identifier: "/NLB_SPACE_ONE/QD_CHAR_2024" },
      frozenForDatasets: false,
    });
    expect(overview!.assignments.length).toBeGreaterThan(0);
    expect(codesOf(overview!.objects.rows)).toContain("QD_B1_001");
    expect(overview!.objects.total).toBe(overview!.objects.rows.length);
    const owners = overview!.datasets.rows.map(({ object }) => object?.code);
    expect(owners).toContain("QD_B1_001");
  });

  it("reads the relations of a dataset", async () => {
    answer("dataset-container");
    const container = await fetchDatasetOverview(session, "any");
    expect(container?.dataset.datasetKind).toBe("CONTAINER");
    expect(container?.components).toHaveLength(2);
    expect(container?.dataset.components).toHaveLength(2);
    expect(container?.containers).toEqual([]);

    answer("dataset-child");
    const child = await fetchDatasetOverview(session, "any");
    expect(codesOf(child!.parents)).toEqual(["NLB_20240116101500001-6001"]);
    expect(child!.children).toEqual([]);
  });
});

it("returns null for what is unknown or not visible", async () => {
  vi.stubGlobal("fetch", async () =>
    Response.json({ result: { objects: [], totalCount: 0 } }),
  );
  const none = vi.fn(async () => Response.json({ result: {} }));
  // Their first request is by permId, the others are searches.
  for (const fetchOverview of [
    fetchSpaceOverview,
    fetchProjectOverview,
    fetchCollectionOverview,
  ]) {
    const search = globalThis.fetch;
    vi.stubGlobal("fetch", (url: string, init: { body: string }) =>
      /"method":"get/.test(init.body) ? none() : search(url, init),
    );
    expect(await fetchOverview(session, "any")).toBeNull();
  }
  vi.stubGlobal("fetch", none);
  expect(await fetchDatasetOverview(session, "any")).toBeNull();
});

describe("fetchDashboardOverview", () => {
  const person = (userId: string) => ({ userId, firstName: "", lastName: "" });
  const project = (day: number, userId: string) => ({
    code: "P",
    permId: { permId: "p" },
    identifier: { identifier: "/S/P" },
    fetchOptions: {},
    registrationDate: 0,
    modificationDate: Date.UTC(2026, 0, day),
    registrator: null,
    modifier: person(userId),
  });
  const space = (code: string, day: number, projects: unknown[]) => ({
    code,
    permId: { permId: code },
    fetchOptions: {},
    description: null,
    registrationDate: 0,
    modificationDate: Date.UTC(2026, 0, day),
    registrator: person("owner"),
    projects,
  });

  it("shows the spaces with the latest change in them or their projects", async () => {
    const objects = [
      space("OLD", 1, []),
      space("NEW", 5, [project(2, "early")]),
      space("ACTIVE", 1, [project(3, "early"), project(9, "late")]),
    ];
    const bodies: string[] = [];
    vi.stubGlobal("fetch", async (_: string, { body }: { body: string }) => {
      bodies.push(body);
      const { method } = JSON.parse(body);
      const answers: Record<string, unknown> = {
        searchSpaces: { objects, totalCount: 3 },
        searchExperiments: { objects: [], totalCount: 7 },
        searchRoleAssignments: { objects: [], totalCount: 0 },
        getSessionInformation: { person: person("late") },
      };
      return Response.json({ result: answers[method] });
    });
    const { spaces, total } = await fetchDashboardOverview(session, 2);
    expect(total).toBe(3);
    expect(spaces).toMatchObject([
      {
        code: "ACTIVE",
        modifiedBy: "late",
        numberOfProjects: 2,
        numberOfCollections: 7,
      },
      { code: "NEW", modifiedBy: "owner", numberOfProjects: 1 },
    ]);
    // Counts only the collections of the spaces it shows.
    expect(
      bodies.filter((body) => body.includes("searchExperiments")),
    ).toHaveLength(2);
    // The user has no role, so none is shown.
    expect(spaces[0].spaceRights).toBeUndefined();
  });
});
