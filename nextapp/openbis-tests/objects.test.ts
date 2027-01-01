import { isDeepStrictEqual } from "node:util";
import { afterAll, beforeAll, expect, it } from "vitest";

import type { PersonDto, Ref, SampleDto } from "@/lib/openbis/dto";
import { createDtoReader, type DtoReader } from "@/lib/openbis/dtoReader";
import {
  fetchObjectOverview,
  type OpenbisObjectOverview,
} from "@/lib/openbis/fetchObjectOverview";
import { fetchEntityPath } from "@/lib/openbis/fetchEntityPath";
import { callOpenbis, dto, type OpenbisSession } from "@/lib/openbis/rpc";
import { getPropertyCodec } from "@/lib/properties/codecs/codecRegistry";
import type { PropertyDataType } from "@/lib/properties/model";
import { connect } from "./connection";

/** Enough to see every type of a test server, and still under a minute. */
const MAX_OBJECTS = Number(process.env.OPENBIS_TEST_MAX_OBJECTS ?? 300);
const PARALLEL = 5;

const DATA_TYPES: PropertyDataType[] = [
  "INTEGER",
  "REAL",
  "BOOLEAN",
  "VARCHAR",
  "MULTILINE_VARCHAR",
  "HYPERLINK",
  "DATE",
  "TIMESTAMP",
  "CONTROLLEDVOCABULARY",
  "OBJECT",
  "MATERIAL",
  "XML",
  "JSON",
  "ARRAY_INTEGER",
  "ARRAY_REAL",
  "ARRAY_STRING",
  "ARRAY_TIMESTAMP",
];

const sampleOptions = (fields = {}) =>
  dto("sample.fetchoptions.SampleFetchOptions", fields);

/** Requests less than the adapter: relations without their own fields. */
const RAW_OPTIONS = sampleOptions({
  type: dto("sample.fetchoptions.SampleTypeFetchOptions", {
    propertyAssignments: dto(
      "property.fetchoptions.PropertyAssignmentFetchOptions",
      { propertyType: dto("property.fetchoptions.PropertyTypeFetchOptions") },
    ),
  }),
  properties: dto("property.fetchoptions.PropertyFetchOptions"),
  sampleProperties: sampleOptions(),
  space: dto("space.fetchoptions.SpaceFetchOptions"),
  project: dto("project.fetchoptions.ProjectFetchOptions"),
  experiment: dto("experiment.fetchoptions.ExperimentFetchOptions"),
  parents: sampleOptions(),
  children: sampleOptions(),
  container: sampleOptions(),
  components: sampleOptions(),
  dataSets: dto("dataset.fetchoptions.DataSetFetchOptions"),
  tags: dto("tag.fetchoptions.TagFetchOptions"),
  registrator: dto("person.fetchoptions.PersonFetchOptions"),
  modifier: dto("person.fetchoptions.PersonFetchOptions"),
});

type WithPermId = { permId: Ref<{ permId: string }> };

/** What openBIS says about an object, in the form of `fromAdapter`. */
function fromOpenbis(reader: DtoReader, raw: SampleDto) {
  const idOf = <T extends WithPermId>(ref: Ref<T> | null) =>
    ref === null ? null : reader.read(reader.read(ref).permId).permId;
  const idsOf = <T extends WithPermId>(refs: Ref<T>[] | null) =>
    (refs ?? []).map(idOf).sort();
  const userOf = (ref: Ref<PersonDto> | null) =>
    ref === null ? undefined : reader.read(ref).userId;
  const type = reader.read(raw.type!);
  const relations = [raw.parents, raw.children, raw.components].map(idsOf);
  return {
    code: raw.code,
    identifier: reader.read(raw.identifier).identifier,
    type: type.code,
    space: idOf(raw.space),
    project: idOf(raw.project),
    collection: idOf(raw.experiment),
    container: idOf(raw.container),
    parents: idsOf(raw.parents),
    children: idsOf(raw.children),
    components: idsOf(raw.components),
    datasets: idsOf(raw.dataSets),
    // The object has its relations a second time, as references.
    references: relations,
    tags: (raw.tags ?? []).map((tag) => reader.read(tag).code).sort(),
    registered: [raw.registrationDate, userOf(raw.registrator)],
    modified: [raw.modificationDate, userOf(raw.modifier)],
    frozen: [
      raw.frozen,
      raw.frozenForParents,
      raw.frozenForChildren,
      raw.frozenForComponents,
      raw.frozenForDataSets,
    ],
    properties: raw.properties ?? {},
    referenceObjects: [
      ...new Set(idsOf(Object.values(raw.sampleProperties ?? {}).flat())),
    ],
    assignments: (type.propertyAssignments ?? [])
      .map((ref) => reader.read(ref))
      .sort((a, b) => a.ordinal - b.ordinal)
      .map((assignment) => {
        const { code, dataType } = reader.read(assignment.propertyType);
        return [
          code,
          dataType === "SAMPLE" ? "OBJECT" : dataType,
          assignment.mandatory,
        ].join(" ");
      }),
  };
}

function fromAdapter({
  object,
  ...overview
}: OpenbisObjectOverview): ReturnType<typeof fromOpenbis> {
  const idsOf = (entities: { permId: string }[]) =>
    entities.map(({ permId }) => permId).sort();
  return {
    code: object.code,
    identifier: object.identifier,
    type: object.type.code,
    space: object.space && object.space.permId,
    project: object.project && object.project.permId,
    collection: object.collection && object.collection.permId,
    container: overview.container && overview.container.permId,
    parents: idsOf(overview.parents),
    children: idsOf(overview.children),
    components: idsOf(overview.components),
    datasets: idsOf(overview.datasets),
    references: [object.parents, object.children, object.components].map(
      (refs) => idsOf(refs ?? []),
    ),
    tags: [...(object.tags ?? [])].sort(),
    registered: [object.registrationDate.getTime(), object.registrator?.userId],
    modified: [object.modificationDate.getTime(), object.modifier?.userId],
    frozen: [
      object.frozen,
      object.frozenForParents,
      object.frozenForChildren,
      object.frozenForComponents,
      object.frozenForDatasets,
    ],
    properties: object.properties,
    referenceObjects: idsOf(overview.referenceObjects),
    assignments: overview.assignments.map(({ propertyType, mandatory }) =>
      [propertyType.code, propertyType.dataType, mandatory].join(" "),
    ),
  } as ReturnType<typeof fromOpenbis>;
}

/** Of two lists only the entries that differ, so that a message stays short. */
function differenceOf(expected: unknown, actual: unknown): string {
  const without = (list: unknown[], other: unknown[]) =>
    list.filter((entry) => !other.some((o) => isDeepStrictEqual(entry, o)));
  const [a, b] =
    Array.isArray(expected) && Array.isArray(actual)
      ? [without(expected, actual), without(actual, expected)]
      : [expected, actual];
  return `openBIS has ${JSON.stringify(a)}, the adapter ${JSON.stringify(b)}`;
}

let session: OpenbisSession;
beforeAll(async () => {
  session = await connect();
});
afterAll(async () => {
  if (session) await callOpenbis(session, "logout");
});

const requestObject = (permId: string, options: object) =>
  callOpenbis<Record<string, SampleDto>>(session, "getSamples", [
    [dto("sample.id.SamplePermId", { permId })],
    options,
  ]);

it("reads every object as openBIS has it", async () => {
  const found = await callOpenbis<{
    objects: SampleDto[];
    totalCount: number;
  }>(session, "searchSamples", [
    dto("sample.search.SampleSearchCriteria"),
    sampleOptions({ from: 0, count: MAX_OBJECTS }),
  ]);
  const reader = createDtoReader(found);
  const permIds = found.objects.map((o) => reader.read(o.permId).permId);
  expect(permIds, "The user sees no objects").not.toEqual([]);

  const problems: string[] = [];
  const types = new Map<string, { objects: number; ms: number }>();
  const values = new Map<string, number>();

  const check = async (permId: string) => {
    const answer = await requestObject(permId, RAW_OPTIONS);
    const start = performance.now();
    const overview = await fetchObjectOverview(session, permId);
    const ms = performance.now() - start;
    const [raw] = Object.values(answer);
    if (!raw || !overview) {
      // Deleted in the meantime, if both miss it.
      if (raw || overview) problems.push(`${permId}: only one side found it`);
      return;
    }

    const expected = fromOpenbis(createDtoReader(answer), raw);
    const actual = fromAdapter(overview);
    for (const key of Object.keys(expected) as (keyof typeof expected)[])
      if (!isDeepStrictEqual(actual[key], expected[key]))
        problems.push(
          `${expected.identifier}, ${key}: ${differenceOf(expected[key], actual[key])}`,
        );

    // The path has the same entities as the object.
    const path = await fetchEntityPath(session, "OBJECT", permId);
    const above = [expected.space, expected.project, expected.collection];
    const missing = [...above, permId].filter(
      (id) => id !== null && !path.some((entity) => entity.permId === id),
    );
    if (missing.length > 0)
      problems.push(`${expected.identifier}: ${missing} missing in the path`);

    // The forms can only edit what the codecs understand.
    for (const { propertyType } of overview.assignments) {
      const value = overview.object.properties[propertyType.code];
      if (value === undefined) continue;
      const kind = propertyType.dataType;
      values.set(kind, (values.get(kind) ?? 0) + 1);
      const parsed = getPropertyCodec(propertyType)?.parse(value);
      if (parsed && !parsed.ok)
        problems.push(
          `${expected.identifier}, ${propertyType.code}: ${kind} value ${JSON.stringify(value)} is not understood`,
        );
    }

    const type = types.get(expected.type) ?? { objects: 0, ms: 0 };
    types.set(expected.type, { objects: type.objects + 1, ms: type.ms + ms });
  };

  const queue = [...permIds];
  await Promise.all(
    Array.from({ length: PARALLEL }, async () => {
      for (let id = queue.shift(); id; id = queue.shift()) await check(id);
    }),
  );

  console.log(`Compared ${permIds.length} of ${found.totalCount} objects`);
  console.table(
    [...types].map(([type, { objects, ms }]) => ({
      type,
      objects,
      "ms per object": Math.round(ms / objects),
    })),
  );
  const missing = DATA_TYPES.filter((type) => !values.has(type));
  console.log(
    `Values: ${[...values].map(([type, count]) => `${type} ${count}`).join(", ")}`,
  );
  if (missing.length > 0)
    console.log(`Not tested, because no object has one: ${missing.join(", ")}`);
  expect(problems).toEqual([]);
});

it("returns null for an unknown object", async () => {
  expect(await fetchObjectOverview(session, "NO-SUCH-OBJECT")).toBeNull();
  expect(await fetchEntityPath(session, "OBJECT", "NO-SUCH-OBJECT")).toEqual(
    [],
  );
});
