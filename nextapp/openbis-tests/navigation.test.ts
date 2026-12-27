import { afterAll, beforeAll, describe, expect, it } from "vitest";

import type { NavigationNode, NavigationQuery } from "@/lib/navigation/model";
import type { Ref, SampleDto, SearchResultDto } from "@/lib/openbis/dto";
import { createDtoReader, type DtoReader } from "@/lib/openbis/dtoReader";
import { fetchNavigationChildren } from "@/lib/openbis/fetchNavigationChildren";
import { fetchNavigationEntities } from "@/lib/openbis/fetchNavigationEntities";
import { fetchNavigationPath } from "@/lib/openbis/fetchNavigationPath";
import { callOpenbis, dto, type OpenbisSession } from "@/lib/openbis/rpc";
import { connect } from "./connection";

/** Of each kind of check; every one is a request of its own. */
const MAX_OBJECTS = Number(process.env.OPENBIS_TEST_MAX_OBJECTS ?? 300);
const PARALLEL = 5;

const options = (type: string, fields?: Record<string, unknown>) =>
  dto(`${type}FetchOptions`, fields);
const space = options("space.fetchoptions.Space");
const project = options("project.fetchoptions.Project");
const collection = options("experiment.fetchoptions.Experiment");
const place = { space, project, experiment: { ...collection, project } };

let session: OpenbisSession;
beforeAll(async () => {
  session = await connect();
});
afterAll(async () => {
  if (session) await callOpenbis(session, "logout");
});

async function inParallel<T>(items: T[], run: (item: T) => Promise<void>) {
  const queue = [...items];
  await Promise.all(
    Array.from({ length: PARALLEL }, async () => {
      for (let item = queue.shift(); item; item = queue.shift())
        await run(item);
    }),
  );
}

const level = (parent: NavigationNode | null, text = "", limit = 1e6) =>
  fetchNavigationChildren(session, {
    parent,
    sort: { by: "name", direction: "asc" },
    text,
    limit,
  } satisfies NavigationQuery);

/** On 20.10, entities of two kinds can share a permId. */
const keyOf = (node: NavigationNode | null) =>
  node ? `${node.kind} ${node.permId}` : "ROOT ";

type WithIds = { permId: Ref<{ permId: string }> };
const idOf = (reader: DtoReader, ref: Ref<WithIds>) =>
  reader.read(reader.read(ref).permId).permId;

/** The ids above an object in a request of its own, without the tree's rules. */
async function loadObjects() {
  const found = await callOpenbis<SearchResultDto<SampleDto>>(
    session,
    "searchSamples",
    [
      dto("sample.search.SampleSearchCriteria"),
      options("sample.fetchoptions.Sample", {
        ...place,
        parents: options("sample.fetchoptions.Sample", place),
        properties: options("property.fetchoptions.Property"),
      }),
    ],
  );
  const reader = createDtoReader(found);
  const placeId = (dto: SampleDto) => {
    const ref = dto.experiment ?? dto.project ?? dto.space;
    return ref === null ? null : idOf(reader, ref as Ref<WithIds>);
  };
  return found.objects.map((ref) => {
    const dto = reader.read(ref);
    const place = placeId(dto);
    const parents = (dto.parents ?? [])
      .map((parent) => reader.read(parent))
      .filter((parent) => placeId(parent) === place)
      .map((parent) => idOf(reader, parent));
    const { $NAME, NAME } = dto.properties ?? {};
    return {
      permId: idOf(reader, dto),
      code: dto.code,
      name: $NAME ?? NAME,
      place,
      above: parents.length > 0 ? parents : place === null ? [] : [place],
    };
  });
}

/** Every space, project, and collection as `<id of what it is in> > <id>`. */
async function loadContainers(): Promise<string[]> {
  type Container = WithIds & {
    space?: Ref<WithIds>;
    project?: Ref<WithIds>;
  };
  const results = await Promise.all(
    (
      [
        ["searchSpaces", "space.search.Space", space],
        ["searchProjects", "project.search.Project", { ...project, space }],
        [
          "searchExperiments",
          "experiment.search.Experiment",
          { ...collection, project },
        ],
      ] as const
    ).map(([method, criteria, fetchOptions]) =>
      callOpenbis<SearchResultDto<Container>>(session, method, [
        dto(`${criteria}SearchCriteria`),
        fetchOptions,
      ]),
    ),
  );
  return results.flatMap((result) => {
    const reader = createDtoReader(result);
    return result.objects.map((ref) => {
      const { project, space } = reader.read(ref);
      const above = project ?? space;
      return `${above ? idOf(reader, above) : ""} > ${idOf(reader, ref)}`;
    });
  });
}

describe("side navigation", () => {
  it("has every entity once below each of its parents", async () => {
    const objects = await loadObjects();
    /** The entries of every level by their parent. */
    const tree = new Map<string, NavigationNode[]>();
    let open: (NavigationNode | null)[] = [null];
    while (open.length > 0) {
      const next: NavigationNode[] = [];
      await inParallel(
        open.map((parent) => ({ parent })),
        async ({ parent }) => {
          const { nodes, total } = await level(parent);
          expect(total).toBe(nodes.length);
          if (parent)
            expect(nodes.length > 0, `${parent.kind} ${parent.code}`).toBe(
              parent.hasChildren,
            );
          tree.set(keyOf(parent), nodes);
          next.push(
            ...nodes.filter((n) => n.hasChildren || n.kind !== "OBJECT"),
          );
        },
      );
      // An object with two parents is opened only once.
      open = [...new Map(next.map((n) => [keyOf(n), n])).values()].filter(
        (node) => !tree.has(keyOf(node)),
      );
    }
    const inTree = [...tree].flatMap(([parent, nodes]) =>
      nodes.map((node) => `${parent.split(" ")[1]} > ${node.permId}`),
    );
    const expected = [
      ...(await loadContainers()),
      ...objects.flatMap(({ permId, above }) =>
        above.map((parent) => `${parent} > ${permId}`),
      ),
    ];
    expect(inTree.toSorted()).toEqual(expected.toSorted());
    console.log(`Compared ${inTree.length} entries of the tree`);
  }, 120_000);

  it("finds the path of every object, along existing levels", async () => {
    const objects = (await loadObjects()).slice(0, MAX_OBJECTS);
    await inParallel(objects, async ({ permId, above }) => {
      const path = await fetchNavigationPath(session, "OBJECT", permId);
      const ids = path.map((node) => String(node.permId));
      if (above.length === 0) return expect(ids).toEqual([]);
      expect(ids.at(-1)).toBe(permId);
      expect(above).toContain(ids.at(-2));
      expect(path[0].kind).toBe("SPACE");
    });
  }, 120_000);

  it("filters by name and code on every level", async () => {
    const objects = (await loadObjects()).filter(({ above }) => above.length);
    // Spread over the server; a part of the code and one of the name.
    const step = Math.max(1, Math.floor(objects.length / 15));
    const samples = objects.filter((_, i) => i % step === 0);
    await inParallel(samples, async ({ permId, code, name }) => {
      const path = await fetchNavigationPath(session, "OBJECT", permId);
      const texts = [code.slice(1).toLowerCase()];
      if (typeof name === "string") texts.push(name.slice(0, 12).toUpperCase());
      for (const text of texts) {
        for (const [i, node] of path.entries()) {
          const { nodes } = await level(path[i - 1] ?? null, text);
          const found = nodes.find((n) => n.permId === node.permId);
          expect(found, `"${text}": ${node.kind} ${node.code}`).toBeDefined();
          if (i < path.length - 1) expect(found!.hasMatchesBelow).toBe(true);
        }
      }
    });
  }, 120_000);

  it("leaves out entries without a match, also for special characters", async () => {
    for (const text of ["no such entity", "?", "*", "%", "\\", "'"]) {
      const { nodes } = await level(null, text);
      for (const node of nodes) {
        if (!node.hasMatchesBelow) continue;
        const below = await level(node, text);
        expect(below.total, `"${text}" in ${node.code}`).toBeGreaterThan(0);
      }
    }
    expect((await level(null, "no such entity")).total).toBe(0);
  });

  it("loads entities by their ids", async () => {
    const [object] = (await loadObjects()).filter(({ above }) => above.length);
    const path = await fetchNavigationPath(session, "OBJECT", object.permId);
    const pages = path.map(({ kind, permId }) => ({ kind, id: permId }));
    const unknown = pages.map(({ kind }) => ({ kind, id: "NO-SUCH-ENTITY" }));
    const nodes = await fetchNavigationEntities(session, [
      ...pages.toReversed(),
      ...unknown,
    ]);
    expect(nodes).toEqual(path.toReversed());
  });
});
