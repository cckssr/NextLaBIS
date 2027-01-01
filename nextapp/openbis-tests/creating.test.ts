import { afterAll, beforeAll, describe, expect, it } from "vitest";

import type {
  EntityCreation,
  EntityCreationResult,
  TypedCreatableKind,
} from "@/lib/entities/newEntity";
import {
  createProject,
  createSpace,
  createTypedEntity,
} from "@/lib/openbis/createEntity";
import { fetchCanCreate } from "@/lib/openbis/fetchCanCreate";
import { fetchCollectionOverview } from "@/lib/openbis/fetchCollectionOverview";
import {
  fetchNewCollection,
  fetchNewObject,
} from "@/lib/openbis/fetchNewEntity";
import { fetchObjectOverview } from "@/lib/openbis/fetchObjectOverview";
import { fetchPlaces } from "@/lib/openbis/fetchPlaces";
import { fetchProjectOverview } from "@/lib/openbis/fetchProjectOverview";
import { fetchSpaceOverview } from "@/lib/openbis/fetchSpaceOverview";
import {
  canCreateSpaces,
  fetchOwnRoles,
  fetchSpaceRoles,
} from "@/lib/openbis/fetchSpaceRoles";
import { fetchTypeChoice } from "@/lib/openbis/fetchTypeChoice";
import { callOpenbis, dto, type OpenbisSession } from "@/lib/openbis/rpc";
import { isSamePropertyValue } from "@/lib/properties/form/formValues";
import type {
  RawPropertyValue,
  RawPropertyValues,
} from "@/lib/properties/model";
import { isRichTextProperty } from "@/lib/richText/richTextValue";
import { toCleanHtml } from "@/lib/richText/safeHtml";
import { entityHref } from "@/lib/utils/entityHref";
import type { PlannedEntity } from "../openbis-seed/planMockData";
import { createPlan } from "../openbis-seed/seedOpenbis";
import { connect } from "./connection";
import {
  createTestSpace,
  mayWrite,
  removeSpace,
  type TestSpace,
} from "./testSpace";

// These tests write, only in a space of their own that they delete again.
if (!mayWrite)
  console.log("Creating is not tested: OPENBIS_TEST_WRITE is not 1");

let session: OpenbisSession;
let space: TestSpace;
let planned: PlannedEntity[];
/** Two types of objects that demand nothing. */
let simpleType = "";
let otherType = "";
/** Id of the project of the test as a place. */
let projectPlace = "";

beforeAll(async () => {
  if (!mayWrite) return;
  session = await connect();
  const plan = await createPlan(session);
  planned = plan.entities;
  [simpleType, otherType] = planned
    .filter(({ kind }) => kind === "OBJECT")
    .map(({ typeCode }) => typeCode)
    .filter((code, index, codes) => codes.indexOf(code) === index)
    .filter(
      (code) =>
        !plan.types
          .find((type) => type.code === code)
          ?.assignments.some(({ mandatory }) => mandatory),
    );
  space = await createTestSpace(session, "CREATING");
  projectPlace = entityHref("PROJECT", space.projectId);
});

afterAll(async () => {
  if (!session) return;
  await space?.remove();
  await callOpenbis(session, "logout");
});

/** Creates it, and fails if openBIS refuses. */
async function create(
  kind: TypedCreatableKind,
  creation: Partial<EntityCreation> & { typeCode: string },
) {
  const result = await createTypedEntity(session, kind, {
    placeId: projectPlace,
    properties: {},
    ...creation,
  });
  if (!result.ok)
    throw new Error(`${creation.typeCode}: ${JSON.stringify(result)}`);
  return result;
}

const loadObject = async (permId: string) =>
  (await fetchObjectOverview(session, permId))!;

/** One mock of each type, the one with the most values. */
const examplesOf = (kind: TypedCreatableKind) => [
  ...new Map(
    planned
      .filter((entity) => entity.kind === kind)
      .sort(
        (a, b) =>
          Object.keys(a.properties).length - Object.keys(b.properties).length,
      )
      .map((entity) => [entity.typeCode, entity]),
  ).values(),
];

const codeOf = (result: EntityCreationResult) =>
  result.ok ? null : result.codeError;

describe.runIf(mayWrite)("creating", () => {
  it("creates an object of every type with its values", async () => {
    const problems: string[] = [];
    const copied: string[] = [];
    for (const { typeCode, properties } of examplesOf("OBJECT")) {
      const form = await fetchNewObject(session, {
        typeCode,
        placeId: projectPlace,
      });
      expect(form?.place?.permId, typeCode).toBe(space.projectId);
      const values: RawPropertyValues = {};
      for (const assignment of form!.assignments) {
        const { propertyType, unique } = assignment;
        const value = properties[propertyType.code];
        // Also those without an editor: a duplicate has them from its source.
        if (value === undefined) continue;
        values[propertyType.code] = unique
          ? String(value).replace(/\d/g, () =>
              String(Math.floor(Math.random() * 10)),
            )
          : isRichTextProperty(propertyType) && typeof value === "string"
            ? toCleanHtml(value)
            : value;
      }
      const { permId, code } = await create("OBJECT", {
        typeCode,
        properties: values,
      });
      expect(code).toMatch(
        new RegExp(`^${form!.type.generatedCodePrefix}\\d+$`),
      );
      const { object, referenceObjects } = await loadObject(permId);
      // The seed names objects by their identifier; openBIS returns the permId.
      const permIds = new Map(
        referenceObjects.map((ref) => [ref.identifier, ref.permId as string]),
      );
      const toPermIds = (value: RawPropertyValue): RawPropertyValue =>
        JSON.parse(
          JSON.stringify(value),
          (_, item) => permIds.get(item) ?? item,
        );
      expect(object).toMatchObject({
        code,
        type: { code: typeCode },
        identifier: `/${space.code}/PROJECT/${code}`,
      });
      for (const { propertyType } of form!.assignments) {
        const { code: property } = propertyType;
        if (
          values[property] !== undefined &&
          !isSamePropertyValue(
            propertyType,
            object.properties[property],
            toPermIds(values[property]),
          )
        )
          problems.push(
            `${typeCode} ${property}: wrote ${JSON.stringify(values[property])}, read ${JSON.stringify(object.properties[property])}`,
          );
      }
      // openBIS demands values that only a script may write, also of a copy.
      if (
        form!.assignments.some(
          ({ mandatory, plugin }) =>
            mandatory && plugin?.type === "MANAGED_PROPERTY",
        )
      ) {
        const copy = await fetchNewObject(session, { sourceId: permId });
        await create("OBJECT", { typeCode, properties: copy!.properties });
        copied.push(typeCode);
      }
    }
    expect(problems).toEqual([]);
    console.log(`Copied with values of a script: ${copied.join(", ")}`);
  });

  it("creates collections, counted per project", async () => {
    for (const [index, { typeCode, properties }] of examplesOf(
      "COLLECTION",
    ).entries()) {
      const form = await fetchNewCollection(session, {
        typeCode,
        projectId: projectPlace,
      });
      expect(form?.place?.permId).toBe(space.projectId);
      const { permId, code } = await create("COLLECTION", {
        typeCode,
        properties,
      });
      expect(code).toBe(`PROJECT_EXP_${index + 1}`);
      const { collection } = (await fetchCollectionOverview(session, permId))!;
      expect(collection.identifier).toBe(`/${space.code}/PROJECT/${code}`);
      expect(Object.keys(collection.properties).sort()).toEqual(
        Object.keys(properties).sort(),
      );
    }
  });

  it("puts an object into a collection, linked at once", async () => {
    const collection = await create("COLLECTION", {
      typeCode: "NLB_COLLECTION",
      code: "with_objects",
    });
    expect(collection.code).toBe("WITH_OBJECTS");
    const placeId = entityHref("COLLECTION", collection.permId);
    const typeCode = simpleType;
    const parent = await create("OBJECT", { typeCode, placeId });
    const child = await create("OBJECT", { typeCode, placeId });
    const { permId } = await create("OBJECT", {
      typeCode,
      placeId,
      parents: [parent.permId],
      children: [child.permId],
    });
    const { object, parents, children } = await loadObject(permId);
    expect(object.collection?.permId).toBe(collection.permId);
    expect(object.project?.permId).toBe(space.projectId);
    expect(parents.map((o) => o.permId)).toEqual([parent.permId]);
    expect(children.map((o) => o.permId)).toEqual([child.permId]);

    // The duplicate starts with the same place and parents.
    const copy = await fetchNewObject(session, { sourceId: permId });
    expect(copy?.place).toMatchObject({
      kind: "COLLECTION",
      permId: collection.permId,
    });
    expect(copy?.parents?.map((o) => o.permId)).toEqual([parent.permId]);

    // A new child starts with its parent.
    const { permId: parentId } = parent;
    const newChild = await fetchNewObject(session, { typeCode, parentId });
    expect(newChild?.parent?.code).toBe(parent.code);
    expect(newChild?.parents?.map((o) => o.permId)).toEqual([parentId]);

    const choice = await fetchTypeChoice(session, "OBJECT", placeId, parentId);
    expect(choice.parent?.code).toBe(parent.code);
    expect(choice.types.filter((type) => type.usedInPlace > 0)).toMatchObject([
      { code: typeCode, usedInPlace: 3 },
    ]);
  });

  it("marks the type a collection is meant for", async () => {
    const example = examplesOf("COLLECTION").find(({ properties }) =>
      Object.keys(properties).some((code) => /DEFAULT_OBJECT_TYPE$/.test(code)),
    );
    if (!example) return console.log("No collection with a default type");
    const { permId } = await create("COLLECTION", example);
    const { types } = await fetchTypeChoice(
      session,
      "OBJECT",
      entityHref("COLLECTION", permId),
    );
    const [code] = Object.keys(example.properties).filter((key) =>
      /DEFAULT_OBJECT_TYPE$/.test(key),
    );
    expect(types.filter((type) => type.isDefault).map((t) => t.code)).toEqual(
      types.some((type) => type.code === example.properties[code])
        ? [example.properties[code]]
        : [],
    );
  });

  it("refuses a taken code, and generates one that is free", async () => {
    const typeCode = simpleType;
    const first = await create("OBJECT", { typeCode });
    const again = await createTypedEntity(session, "OBJECT", {
      typeCode,
      placeId: projectPlace,
      code: first.code.toLowerCase(),
      properties: {},
    });
    expect(codeOf(again)).toMatch(first.code);
    // The next one belongs to an object of another type.
    const following = (step: number) =>
      first.code.replace(/\d+$/, (number) => String(Number(number) + step));
    await create("OBJECT", { typeCode: otherType, code: following(1) });
    expect((await create("OBJECT", { typeCode })).code).toBe(following(2));

    const code = "TAKEN";
    await create("COLLECTION", { typeCode: "NLB_COLLECTION", code });
    const collection = await createTypedEntity(session, "COLLECTION", {
      typeCode: "NLB_COLLECTION",
      placeId: projectPlace,
      code,
      properties: {},
    });
    expect(codeOf(collection)).toMatch(code);
  });

  it("skips the code of a collection in the trash", async () => {
    const typeCode = "NLB_COLLECTION";
    const { permId, code } = await create("COLLECTION", { typeCode });
    const deletion = await callOpenbis(session, "deleteExperiments", [
      [dto("experiment.id.ExperimentPermId", { permId })],
      dto("experiment.delete.ExperimentDeletionOptions", { reason: "Test" }),
    ]);
    const next = await create("COLLECTION", { typeCode });
    expect(next.code).not.toBe(code);
    await callOpenbis(session, "confirmDeletions", [[deletion]]);
  });

  it("creates nothing if one part is refused", async () => {
    const typeCode = simpleType;
    const code = "REFUSED";
    const refused = async (creation: Partial<EntityCreation>) =>
      createTypedEntity(session, "OBJECT", {
        typeCode,
        placeId: projectPlace,
        code,
        properties: {},
        ...creation,
      });
    expect(await refused({ parents: ["NO-SUCH-OBJECT"] })).toMatchObject({
      ok: false,
      formError: expect.any(String),
    });
    expect(await refused({ typeCode: "NO_SUCH_TYPE" })).toMatchObject({
      formError: expect.stringContaining("NO_SUCH_TYPE"),
    });
    expect(await refused({ placeId: "/project/1-1" })).toMatchObject({
      formError: expect.any(String),
    });

    for (const { typeCode } of examplesOf("OBJECT")) {
      const { assignments } = (await fetchNewObject(session, { typeCode }))!;
      const mandatory = assignments.filter((a) => a.mandatory);
      if (mandatory.length === 0) continue;
      const result = await refused({ typeCode });
      const [property] = Object.keys(
        (!result.ok && result.propertyErrors) || {},
      );
      expect(mandatory.map((a) => a.propertyType.code)).toContain(property);
      expect(result).toMatchObject({
        propertyErrors: { [property]: "Required" },
      });
    }
    // The code is still free.
    await create("OBJECT", { typeCode, code });
  });

  it("creates projects", async () => {
    const creation = {
      placeId: entityHref("SPACE", space.code),
      code: "second",
      description: "<p>Oxide <strong>films</strong></p><script>x</script>",
    };
    const result = await createProject(session, creation);
    if (!result.ok) throw new Error(JSON.stringify(result));
    const { project } = (await fetchProjectOverview(session, result.permId))!;
    expect(project).toMatchObject({
      identifier: `/${space.code}/SECOND`,
      description: "<p>Oxide <strong>films</strong></p>",
    });
    expect(codeOf(await createProject(session, creation))).toMatch("SECOND");
  });

  it("creates spaces, with the user as administrator", async () => {
    expect(canCreateSpaces(await fetchOwnRoles(session))).toBe(true);
    const code = `${space.code}_2`;
    const creation = {
      code: code.toLowerCase(),
      description: "<p>Oxide <strong>films</strong></p><script>x</script>",
    };
    expect(await createSpace(session, creation)).toEqual({
      ok: true,
      permId: code,
      code,
    });
    try {
      expect((await fetchSpaceOverview(session, code))?.space).toMatchObject({
        code,
        description: "<p>Oxide <strong>films</strong></p>",
      });
      expect((await fetchSpaceRoles(session))(code)).toBe("ADMIN");
      expect(codeOf(await createSpace(session, creation))).toMatch(code);
    } finally {
      await removeSpace(session, code);
    }
  });

  it("offers the places where the user can create something", async () => {
    const spaces = await fetchPlaces(session, "PROJECT");
    expect(spaces.map(({ permId }) => permId)).toContain(space.code);
    const projects = await fetchPlaces(session, "COLLECTION");
    expect(projects.map(({ permId }) => permId)).toContain(space.projectId);
    const both = await fetchPlaces(session, "OBJECT");
    expect(new Set(both.map(({ kind }) => kind))).toEqual(
      new Set(["PROJECT", "COLLECTION"]),
    );
    expect(await fetchCanCreate(session, "PROJECT", `/${space.code}`)).toBe(
      true,
    );
    for (const kind of ["COLLECTION", "OBJECT"] as const)
      expect(
        await fetchCanCreate(session, kind, `/${space.code}/PROJECT`),
      ).toBe(true);
  });

  it("knows no form for an unknown type, source, or parent", async () => {
    expect(await fetchNewObject(session, { typeCode: "NOPE" })).toBeNull();
    expect(await fetchNewObject(session, { sourceId: "1-1" })).toBeNull();
    expect(
      await fetchNewObject(session, { typeCode: simpleType, parentId: "1-1" }),
    ).toBeNull();
    expect(await fetchNewCollection(session, { typeCode: "NOPE" })).toBeNull();
  });
});
