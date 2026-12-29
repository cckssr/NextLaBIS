import { afterAll, beforeAll, describe, expect, it } from "vitest";

import type { OpenbisEntityKind } from "@/lib/model/OpenBISModel";
import type {
  DataSetDto,
  ExperimentDto,
  ProjectDto,
  Ref,
  RoleAssignmentDto,
  SampleDto,
  SearchResultDto,
  SpaceDto,
} from "@/lib/openbis/dto";
import { createDtoReader, type DtoReader } from "@/lib/openbis/dtoReader";
import { fetchCollectionOverview } from "@/lib/openbis/fetchCollectionOverview";
import { fetchDashboardOverview } from "@/lib/openbis/fetchDashboardOverview";
import { fetchDatasetOverview } from "@/lib/openbis/fetchDatasetOverview";
import {
  fetchDatasetList,
  fetchObjectList,
} from "@/lib/openbis/fetchEntityList";
import { fetchEntityPath } from "@/lib/openbis/fetchEntityPath";
import { fetchProjectOverview } from "@/lib/openbis/fetchProjectOverview";
import { fetchSpaceRoles } from "@/lib/openbis/fetchSpaceRoles";
import { fetchSpaceOverview } from "@/lib/openbis/fetchSpaceOverview";
import { callOpenbis, dto, type OpenbisSession } from "@/lib/openbis/rpc";
import { getPropertyCodec } from "@/lib/properties/codecs/codecRegistry";
import {
  firstPageOf,
  type EntityListQuery,
  type ListPage,
} from "@/lib/entities/entityList";
import type { PropertiesOverview } from "@/lib/entities/model";
import type { RawPropertyValues } from "@/lib/properties/model";
import { connect } from "./connection";

/** Of each kind; every one is compared with a request of its own. */
const MAX_ENTITIES = Number(process.env.OPENBIS_TEST_MAX_OBJECTS ?? 300);
const PARALLEL = 5;

const options = (
  type: string,
  fields?: Record<string, unknown>,
): Record<string, unknown> => dto(`${type}FetchOptions`, fields);
const space = options("space.fetchoptions.Space");
const project = options("project.fetchoptions.Project");
const collection = options("experiment.fetchoptions.Experiment");
const object = options("sample.fetchoptions.Sample");
const dataset = options("dataset.fetchoptions.DataSet");

type PersonWithRoles = { roleAssignments: Ref<RoleAssignmentDto>[] };
type WithPermId = { permId: Ref<{ permId: string }> };

let session: OpenbisSession;
beforeAll(async () => {
  session = await connect();
});
afterAll(async () => {
  if (session) await callOpenbis(session, "logout");
});

const idOf = (reader: DtoReader, ref: Ref<WithPermId>) =>
  reader.read(reader.read(ref).permId).permId;

const idsOf = (reader: DtoReader, refs: Ref<WithPermId>[] | null) =>
  (refs ?? []).map((ref) => idOf(reader, ref)).sort();

const permIdsOf = (rows: { permId: string }[]) =>
  rows.map(({ permId }) => permId as string).sort();

/** The rows of a list from all of its pages; `first` came with the overview. */
async function allRows<T extends { permId: string }>(
  fetchList: (
    session: OpenbisSession,
    query: EntityListQuery,
  ) => Promise<ListPage<T>>,
  kind: OpenbisEntityKind,
  id: string,
  first: ListPage<T>,
) {
  const rows = [...first.rows];
  const query = firstPageOf({ kind: "OBJECT", place: { kind, id } });
  for (let page = 2; rows.length < first.total; page++) {
    const next = await fetchList(session, { ...query, page });
    expect(next.rows.length, `${id}, page ${page}`).toBeGreaterThan(0);
    rows.push(...next.rows);
  }
  return rows;
}

/** Calls `check` for the entities of one kind that the user sees. */
async function forEach<T extends WithPermId & { code: string }>(
  method: string,
  criteria: string,
  fetchOptions: Record<string, unknown>,
  check: (reader: DtoReader, raw: T, permId: string) => Promise<void>,
) {
  const found = await callOpenbis<SearchResultDto<T>>(session, method, [
    dto(`${criteria}SearchCriteria`),
    { ...fetchOptions, from: 0, count: MAX_ENTITIES },
  ]);
  const reader = createDtoReader(found);
  const queue = [...found.objects];
  await Promise.all(
    Array.from({ length: PARALLEL }, async () => {
      for (let ref = queue.shift(); ref; ref = queue.shift())
        await check(reader, reader.read(ref), idOf(reader, ref));
    }),
  );
  console.log(`${method}: ${found.objects.length} of ${found.totalCount}`);
}

/** The path ends with the entity and has everything it belongs to. */
async function expectPath(
  kind: OpenbisEntityKind,
  permId: string,
  above: (string | null)[],
) {
  const ids = (await fetchEntityPath(session, kind, permId)).map((e) =>
    String(e.permId),
  );
  expect(ids.at(-1), permId).toBe(permId);
  expect(ids, permId).toEqual(
    expect.arrayContaining(above.filter((id) => id !== null)),
  );
}

/** The forms can only edit what the codecs understand. */
function expectReadable(
  { assignments }: PropertiesOverview,
  properties: RawPropertyValues,
) {
  for (const { propertyType } of assignments) {
    const value = properties[propertyType.code];
    if (value === undefined) continue;
    const parsed = getPropertyCodec(propertyType)?.parse(value);
    expect(parsed?.ok ?? true, `${propertyType.code}: ${value}`).toBe(true);
  }
}

describe("pages show what openBIS has", () => {
  it("space", async () => {
    await forEach<SpaceDto>(
      "searchSpaces",
      "space.search.Space",
      {
        ...space,
        projects: project,
        samples: { ...object, project, experiment: collection },
      },
      async (reader, raw, permId) => {
        const overview = await fetchSpaceOverview(session, permId);
        const objects = raw.samples!.filter((ref) => {
          const { project, experiment } = reader.read(ref);
          return project === null && experiment === null;
        });
        expect(overview?.space.code).toBe(raw.code);
        expect(permIdsOf(overview!.projects)).toEqual(
          idsOf(reader, raw.projects),
        );
        expect(
          permIdsOf(
            await allRows(fetchObjectList, "SPACE", permId, overview!.objects),
          ),
        ).toEqual(idsOf(reader, objects));
        await expectPath("SPACE", permId, []);
      },
    );
  });

  it("project", async () => {
    const samples = {
      ...object,
      experiment: collection,
      properties: options("property.fetchoptions.Property"),
    };
    await forEach<ProjectDto>(
      "searchProjects",
      "project.search.Project",
      {
        ...project,
        space,
        samples,
        experiments: { ...collection, samples },
      },
      async (reader, raw, permId) => {
        const overview = await fetchProjectOverview(session, permId);
        const inCollections = (raw.experiments ?? []).flatMap(
          (ref) => reader.read(ref).samples ?? [],
        );
        const isMarked = (ref: Ref<SampleDto>) => {
          const { properties } = reader.read(ref);
          const value =
            properties?.$SHOW_IN_PROJECT_OVERVIEW ??
            properties?.SHOW_IN_PROJECT_OVERVIEW;
          return String(value) === "true";
        };
        const objects = [
          ...raw.samples!.filter((ref) => reader.read(ref).experiment === null),
          ...inCollections.filter(isMarked),
        ];
        expect(overview?.project.code).toBe(raw.code);
        expect(permIdsOf(overview!.collections)).toEqual(
          idsOf(reader, raw.experiments),
        );
        expect(
          permIdsOf(
            await allRows(
              fetchObjectList,
              "PROJECT",
              permId,
              overview!.objects,
            ),
          ),
          permId,
        ).toEqual(idsOf(reader, objects));
        await expectPath("PROJECT", permId, [idOf(reader, raw.space!)]);
      },
    );
  });

  it("collection", async () => {
    await forEach<ExperimentDto>(
      "searchExperiments",
      "experiment.search.Experiment",
      { ...collection, project, samples: object, dataSets: dataset },
      async (reader, raw, permId) => {
        const overview = await fetchCollectionOverview(session, permId);
        expect(overview?.collection).toMatchObject({
          code: raw.code,
          project: { permId: idOf(reader, raw.project!) },
        });
        expect(
          permIdsOf(
            await allRows(
              fetchObjectList,
              "COLLECTION",
              permId,
              overview!.objects,
            ),
          ),
        ).toEqual(idsOf(reader, raw.samples));
        expect(
          permIdsOf(
            await allRows(
              fetchDatasetList,
              "COLLECTION",
              permId,
              overview!.datasets,
            ),
          ),
        ).toEqual(idsOf(reader, raw.dataSets));
        expectReadable(overview!, overview!.collection.properties);
        await expectPath("COLLECTION", permId, [idOf(reader, raw.project!)]);
      },
    );
  });

  it("dataset", async () => {
    await forEach<DataSetDto>(
      "searchDataSets",
      "dataset.search.DataSet",
      {
        ...dataset,
        sample: object,
        experiment: collection,
        parents: dataset,
        children: dataset,
        containers: dataset,
        components: dataset,
      },
      async (reader, raw, permId) => {
        const overview = await fetchDatasetOverview(session, permId);
        const object = raw.sample === null ? null : idOf(reader, raw.sample);
        const collection =
          raw.experiment === null ? null : idOf(reader, raw.experiment);
        expect(overview?.dataset.object?.permId ?? null).toBe(object);
        expect(overview?.dataset.collection?.permId ?? null).toBe(collection);
        for (const key of [
          "parents",
          "children",
          "containers",
          "components",
        ] as const)
          expect(permIdsOf(overview![key]), `${permId} ${key}`).toEqual(
            idsOf(reader, raw[key]),
          );
        expectReadable(overview!, overview!.dataset.properties);
        // The collection can be another one than that of the object.
        await expectPath("DATASET", permId, [object ?? collection]);
      },
    );
  });

  it("roles in the spaces", async () => {
    const roleIn = await fetchSpaceRoles(session);
    // Without the roles of groups, so the user can have more rights.
    const answer = await callOpenbis<Record<string, PersonWithRoles>>(
      session,
      "getPersons",
      [
        [dto("person.id.Me")],
        options("person.fetchoptions.Person", {
          roleAssignments: options(
            "roleassignment.fetchoptions.RoleAssignment",
            { space },
          ),
        }),
      ],
    );
    const reader = createDtoReader(answer);
    const direct = Object.values(answer)[0].roleAssignments.map((ref) =>
      reader.read(ref),
    );
    const roles = ["ADMIN", "POWER_USER", "USER", "OBSERVER"];
    for (const { role, space } of direct) {
      if (space === null || !roles.includes(role)) continue;
      const found = roleIn(reader.read(space).code);
      expect(roles.slice(0, roles.indexOf(role) + 1)).toContain(found);
    }
    if (direct.some((d) => d.role === "ADMIN" && d.roleLevel === "INSTANCE"))
      expect(roleIn("ANY_SPACE")).toBe("ADMIN");
  });

  it("dashboard", async () => {
    const { spaces, total } = await fetchDashboardOverview(session);
    expect(spaces).toHaveLength(total);
    const dates = spaces.map((s) => +s.modificationDate);
    expect(dates).toEqual(dates.toSorted((a, b) => b - a));
    await forEach<SpaceDto>(
      "searchSpaces",
      "space.search.Space",
      { ...space, projects: { ...project, experiments: collection } },
      async (reader, raw) => {
        const collections = (raw.projects ?? []).flatMap(
          (ref) => reader.read(ref).experiments ?? [],
        );
        expect(spaces.find((s) => s.code === raw.code)).toMatchObject({
          numberOfProjects: raw.projects?.length,
          numberOfCollections: collections.length,
        });
      },
    );
  });
});

it("returns null for unknown entities", async () => {
  const id = "NO-SUCH-ENTITY";
  expect(await fetchSpaceOverview(session, id)).toBeNull();
  expect(await fetchProjectOverview(session, id)).toBeNull();
  expect(await fetchCollectionOverview(session, id)).toBeNull();
  expect(await fetchDatasetOverview(session, id)).toBeNull();
  for (const kind of ["SPACE", "PROJECT", "COLLECTION", "DATASET"] as const)
    expect(await fetchEntityPath(session, kind, id)).toEqual([]);
});
