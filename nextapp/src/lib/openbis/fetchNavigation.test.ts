import { afterEach, describe, expect, it, vi } from "vitest";

import type { NavigationQuery } from "@/lib/navigation/model";
import type { OpenbisPermId } from "@/lib/model/OpenBISModel";
import { fetchInventorySpaces } from "./fetchInventorySpaces";
import { fetchNavigationChildren } from "./fetchNavigationChildren";

// The live tests compare the tree with a server (openbis-tests/). These are
// the cases a test server does not have.

const session = { baseUrl: "https://openbis.test", token: "token" };

interface Request {
  method: string;
  /** Without the session token. */
  params: unknown[];
}

/** Answers every call with what `respond` returns for it. */
function stubServer(respond: (request: Request) => unknown) {
  vi.stubGlobal("fetch", async (_url: string, init: { body: string }) => {
    const { method, params } = JSON.parse(init.body);
    return Response.json({
      result: respond({ method, params: params.slice(1) }),
    });
  });
}

const found = (...objects: unknown[]) => ({
  objects,
  totalCount: objects.length,
});

const entity = (code: string, permId = code, more = {}) => ({
  fetchOptions: {},
  permId: { permId },
  code,
  registrationDate: 0,
  modificationDate: 0,
  projects: null,
  experiments: null,
  samples: null,
  ...more,
});

const settings = (space: string, property: string, json: string) => ({
  ...entity("GENERAL_ELN_SETTINGS"),
  space: entity(space),
  properties: { [property]: json },
});

afterEach(() => vi.unstubAllGlobals());

describe("fetchInventorySpaces", () => {
  const inventory = async (...objects: unknown[]) => {
    stubServer(() => found(...objects));
    const isInventory = await fetchInventorySpaces(session);
    return ["MATERIALS", "LAB_METHODS", "PUBLICATIONS", "STOCK", "LAB"].filter(
      isInventory,
    );
  };
  const saved = JSON.stringify({ inventorySpaces: ["STOCK"] });

  it("uses the defaults of the ELN without saved settings", async () => {
    const defaults = ["MATERIALS", "LAB_METHODS", "PUBLICATIONS"];
    expect(await inventory()).toEqual(defaults);
    for (const json of ["{", "null", "[]", '{"inventorySpaces":"STOCK"}'])
      expect(
        await inventory(settings("ELN_SETTINGS", "ELN_SETTINGS", json)),
      ).toEqual(defaults);
  });

  it.each(["ELN_SETTINGS", "$ELN_SETTINGS"])(
    "replaces only the defaults of a saved setting, %s",
    async (property) => {
      expect(
        await inventory(settings("ELN_SETTINGS", property, saved)),
      ).toEqual(["PUBLICATIONS", "STOCK"]);
    },
  );

  it("adds up the settings of all groups", async () => {
    const group = JSON.stringify({ inventorySpaces: ["LAB"] });
    expect(
      await inventory(
        settings("ELN_SETTINGS", "ELN_SETTINGS", saved),
        settings("GROUP_ELN_SETTINGS", "ELN_SETTINGS", group),
      ),
    ).toEqual(["PUBLICATIONS", "STOCK", "LAB"]);
  });

  it("ignores settings in other spaces", async () => {
    expect(
      await inventory(settings("LAB", "ELN_SETTINGS", saved)),
    ).not.toContain("STOCK");
  });
});

describe("the filter of fetchNavigationChildren", () => {
  const query = (parent: string | null): NavigationQuery => ({
    parent: parent ? { kind: "SPACE", permId: parent as OpenbisPermId } : null,
    sort: { by: "name", direction: "asc" },
    text: "run",
    limit: 10,
  });
  const matches = async (parent: string | null) =>
    (await fetchNavigationChildren(session, query(parent))).nodes.map(
      ({ code }) => code,
    );

  it("does not mix up a project and a collection of the same permId", async () => {
    const inProject = entity("COLL", "1", { project: entity("P2", "2") });
    stubServer(({ method }) => {
      if (method === "searchProjects")
        return found(entity("P1", "1"), entity("P2", "2"));
      return method === "searchSamples" ? found() : found(inProject);
    });
    expect(await matches("SPACE")).toEqual(["P2"]);
  });

  it("asks for each entry that too many matches can hide", async () => {
    stubServer(({ method, params: [criteria, fetchOptions] }) => {
      const { count } = fetchOptions as { count?: number };
      const inSpace = ["A", "B", "C"].find((code) =>
        JSON.stringify(criteria).includes(`"value":"${code}"`),
      );
      if (method === "searchSpaces")
        return found(entity("A"), entity("B"), entity("C"));
      // The settings of the ELN have no paging.
      if (method !== "searchSamples" || count === undefined) return found();
      if (inSpace)
        return { objects: [], totalCount: inSpace === "B" ? 1500 : 0 };
      return {
        objects: [entity("RUN1", "1", { space: entity("A") })],
        totalCount: 1501,
      };
    });
    expect(await matches(null)).toEqual(["A", "B"]);
  });

  it("leaves out matches that only fit in place of a backslash", async () => {
    stubServer(({ method }) => {
      if (method === "searchSpaces") return found(entity("A"), entity("B"));
      return method === "searchProjects"
        ? found(entity("RUN1", "1", { space: entity("A") }))
        : found();
    });
    const backslash = { ...query(null), text: "\\" };
    expect(await fetchNavigationChildren(session, backslash)).toEqual({
      nodes: [],
      total: 0,
    });
  });
});
