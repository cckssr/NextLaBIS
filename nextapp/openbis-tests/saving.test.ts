import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { parseCommentLog } from "@/lib/comments/commentLog";
import type { CommentableKind } from "@/lib/comments/model";
import type { EntityPatch, EntitySaveResult } from "@/lib/entities/entityPatch";
import type { OpenbisEntityKind } from "@/lib/model/OpenBISModel";
import { addComment } from "@/lib/openbis/addComment";
import { fetchCanEdit } from "@/lib/openbis/fetchCanEdit";
import { fetchCollectionOverview } from "@/lib/openbis/fetchCollectionOverview";
import { fetchDatasetOverview } from "@/lib/openbis/fetchDatasetOverview";
import { fetchInstanceId } from "@/lib/openbis/fetchInstanceId";
import { fetchObjectOverview } from "@/lib/openbis/fetchObjectOverview";
import { fetchPersons } from "@/lib/openbis/fetchPersons";
import { fetchProjectOverview } from "@/lib/openbis/fetchProjectOverview";
import { fetchSpaceOverview } from "@/lib/openbis/fetchSpaceOverview";
import { callOpenbis, dto, type OpenbisSession } from "@/lib/openbis/rpc";
import { searchLinkableObjects } from "@/lib/openbis/searchLinkableObjects";
import { fetchSessionUser } from "@/lib/openbis/session";
import { updateEntity } from "@/lib/openbis/updateEntity";
import { getPropertyCodec } from "@/lib/properties/codecs/codecRegistry";
import { isSamePropertyValue } from "@/lib/properties/form/formValues";
import { getPropertyLock } from "@/lib/properties/form/propertyAccess";
import type {
  RawPropertyValue,
  RawPropertyValues,
} from "@/lib/properties/model";
import { isRichTextProperty } from "@/lib/richText/richTextValue";
import { toCleanHtml } from "@/lib/richText/safeHtml";
import type { PlannedEntity } from "../openbis-seed/planMockData";
import {
  createEntity,
  createPlan,
  findDataStore,
} from "../openbis-seed/seedOpenbis";
import { connect } from "./connection";
import { createTestSpace, mayWrite, type TestSpace } from "./testSpace";

/**
 * These tests write. Everything they change is in a space of their own, which
 * they delete again.
 */
if (!mayWrite) console.log("Saving is not tested: OPENBIS_TEST_WRITE is not 1");

let session: OpenbisSession;
let store: string | null;
let planned: PlannedEntity[];
/** Properties whose value may exist only once, as type and code. */
let unique: Set<string>;
let space: TestSpace;

/** Creates an entity in the space of the test, like one of the mocks. */
async function create(
  code: string,
  { kind, typeCode, properties }: PlannedEntity,
  object?: string,
): Promise<string> {
  return createEntity(
    session,
    {
      kind,
      typeCode,
      properties,
      // The code of a dataset is unique on the whole server.
      code: kind === "DATASET" ? `${space.code}_${code}` : code,
      identifier: "",
      space: space.code,
      project: `/${space.code}/PROJECT`,
      object,
      parents: [],
      components: [],
      tags: [],
      computed: {},
    },
    store,
  );
}

/** Another value of the same form, for a property that has to be unique. */
const withOtherDigits = (value: RawPropertyValue) =>
  String(value).replace(/\d/g, () => String(Math.floor(Math.random() * 10)));

/** One of the mocks, so that it can be created once more. */
const withUniqueValues = (example: PlannedEntity): PlannedEntity => ({
  ...example,
  properties: Object.fromEntries(
    Object.entries(example.properties).map(([code, value]) => [
      code,
      unique.has(`${example.typeCode} ${code}`)
        ? withOtherDigits(value)
        : value,
    ]),
  ),
});

const save = (kind: OpenbisEntityKind, permId: string, patch: EntityPatch) =>
  updateEntity(session, kind, permId, patch);

const messageOf = (result: EntitySaveResult) =>
  result.ok ? null : result.formError;

const load = async (permId: string) =>
  (await fetchObjectOverview(session, permId))!;

beforeAll(async () => {
  if (!mayWrite) return;
  session = await connect();
  const plan = await createPlan(session);
  planned = plan.entities;
  unique = new Set(
    plan.types.flatMap(({ code, assignments }) =>
      assignments
        .filter((assignment) => assignment.unique)
        .map(({ propertyType }) => `${code} ${propertyType.code}`),
    ),
  );
  store = await findDataStore(session);
  space = await createTestSpace(session, "SAVING");
});

afterAll(async () => {
  if (!session) return;
  await space?.remove();
  await callOpenbis(session, "logout");
});

describe.runIf(mayWrite)("saving", () => {
  /** An object with a name, for tests that need nothing special. */
  let nameCode: string;
  let named: PlannedEntity;
  beforeAll(() => {
    named = planned.find(
      ({ kind, properties }) =>
        kind === "OBJECT" &&
        Object.keys(properties).some((code) => /^\$?NAME$/.test(code)),
    )!;
    nameCode = Object.keys(named.properties).find((code) =>
      /^\$?NAME$/.test(code),
    )!;
  });

  it("clears and writes values of every data type", async () => {
    const written = new Map<string, number>();
    const problems: string[] = [];
    const examples = [
      // One of each type, the one with the most values.
      ...new Map(
        planned
          .filter(({ kind }) => kind === "OBJECT")
          .sort(
            (a, b) =>
              Object.keys(a.properties).length -
              Object.keys(b.properties).length,
          )
          .map((entity) => [entity.typeCode, entity]),
      ).values(),
    ];
    for (const [index, example] of examples.entries()) {
      const permId = await create(
        `EXAMPLE_${index}`,
        withUniqueValues(example),
      );
      const { object, assignments } = await load(permId);
      const before = object.properties;
      const inUse = assignments.filter(
        (assignment) =>
          getPropertyLock(assignment) === null &&
          before[assignment.propertyType.code] !== undefined,
      );

      // As the form does it: parsed, and written back.
      const values: RawPropertyValues = {};
      for (const { propertyType } of inUse) {
        const codec = getPropertyCodec(propertyType)!;
        const parsed = codec.parse(before[propertyType.code]!);
        if (!parsed.ok) throw new Error(`${propertyType.code}: not understood`);
        const value = codec.serialize(parsed.value as never);
        values[propertyType.code] =
          isRichTextProperty(propertyType) && typeof value === "string"
            ? toCleanHtml(value)
            : value;
      }
      const cleared: RawPropertyValues = {};
      for (const { propertyType, mandatory } of inUse)
        if (!mandatory) cleared[propertyType.code] = null;

      expect(
        await save("OBJECT", permId, { properties: cleared, before }),
        example.typeCode,
      ).toEqual({ ok: true });
      const { properties: afterClear } = (await load(permId)).object;
      for (const code of Object.keys(cleared))
        if (afterClear[code] !== undefined)
          problems.push(`${code} is not empty`);

      expect(
        await save("OBJECT", permId, {
          properties: values,
          before: afterClear,
        }),
        example.typeCode,
      ).toEqual({ ok: true });
      const { properties: after } = (await load(permId)).object;
      for (const { propertyType } of inUse) {
        const { code, dataType } = propertyType;
        written.set(dataType, (written.get(dataType) ?? 0) + 1);
        if (!isSamePropertyValue(propertyType, after[code], values[code]))
          problems.push(
            `${code}: wrote ${JSON.stringify(values[code])}, read ${JSON.stringify(after[code])}`,
          );
      }
    }
    console.log(
      `Written: ${[...written].map(([type, count]) => `${type} ${count}`).join(", ")}`,
    );
    expect(problems).toEqual([]);
  });

  it("writes nothing over a change of someone else", async () => {
    const permId = await create("CONFLICT", named);
    const { properties: before } = (await load(permId)).object;
    // Someone else.
    await callOpenbis(session, "updateSamples", [
      [
        dto("sample.update.SampleUpdate", {
          sampleId: dto("sample.id.SamplePermId", { permId }),
          properties: { [nameCode]: "Theirs" },
        }),
      ],
    ]);

    const patch = { properties: { [nameCode]: "Mine" }, before };
    expect(await save("OBJECT", permId, patch)).toEqual({
      ok: false,
      propertyConflicts: { [nameCode]: "Theirs" },
    });
    expect((await load(permId)).object.properties[nameCode]).toBe("Theirs");

    // The user has seen it and saves again.
    expect(
      await save("OBJECT", permId, {
        ...patch,
        before: { [nameCode]: "Theirs" },
      }),
    ).toEqual({ ok: true });
    const { object } = await load(permId);
    expect(object.properties).toEqual({ ...before, [nameCode]: "Mine" });
  });

  it("changes parents and children, all or nothing", async () => {
    const [a, b, c] = [
      await create("A", named),
      await create("B", named),
      await create("C", named),
    ];
    const relationsOf = async (permId: string) => {
      const { parents, children } = await load(permId);
      return [parents, children].map((list) => list.map((o) => o.code));
    };
    const add = (...ids: string[]) => ({ add: ids, remove: [] });

    await save("OBJECT", b, { parents: add(a), children: add(c) });
    expect(await relationsOf(b)).toEqual([["A"], ["C"]]);
    // Twice, as after an answer that got lost.
    expect(await save("OBJECT", b, { parents: add(a) })).toEqual({ ok: true });

    const { properties: before } = (await load(a)).object;
    const circle = await save("OBJECT", a, {
      parents: add(c),
      properties: { [nameCode]: "Not saved" },
      before,
    });
    expect(messageOf(circle)).toMatch(/would descend from itself/);
    expect((await load(a)).object.properties).toEqual(before);

    const swapped = { parents: { add: [c], remove: [a] } };
    expect(
      await save("OBJECT", b, {
        ...swapped,
        children: { add: [], remove: [c] },
      }),
    ).toEqual({ ok: true });
    expect(await relationsOf(b)).toEqual([["C"], []]);
    expect(
      messageOf(await save("OBJECT", b, { parents: add("NO-SUCH-OBJECT") })),
    ).toMatch(/no longer exists/);
  });

  it("saves collections and datasets", async () => {
    const like = (kind: PlannedEntity["kind"]) =>
      planned.find(
        (entity) =>
          entity.kind === kind &&
          Object.keys(entity.properties).some((code) => /^\$?NAME$/.test(code)),
      )!;
    const collection = await create("COLLECTION", like("COLLECTION"));
    const loadCollection = async () =>
      (await fetchCollectionOverview(session, collection))!.collection;
    expect(
      await save("COLLECTION", collection, {
        properties: { [nameCode]: "New name" },
        before: (await loadCollection()).properties,
      }),
    ).toEqual({ ok: true });
    expect((await loadCollection()).properties[nameCode]).toBe("New name");
    expect(await fetchCanEdit(session, "COLLECTION", collection)).toBe(true);

    await create("WITH_DATASET", named);
    const dataset = await create(
      "DATASET",
      like("DATASET"),
      `/${space.code}/PROJECT/WITH_DATASET`,
    );
    const loadDataset = async () =>
      (await fetchDatasetOverview(session, dataset))!.dataset;
    const { modificationDate, properties: before } = await loadDataset();
    expect(
      await save("DATASET", dataset, {
        properties: { [nameCode]: "New name" },
        before,
      }),
    ).toEqual({ ok: true });
    const after = await loadDataset();
    expect(after.properties[nameCode]).toBe("New name");
    // The page starts over with a new date.
    expect(after.modificationDate).not.toEqual(modificationDate);
    expect(await fetchCanEdit(session, "DATASET", dataset)).toBe(true);
  });

  it("saves the description of spaces and projects", async () => {
    for (const [kind, permId, loadCurrent] of [
      [
        "SPACE",
        space.code,
        async () => (await fetchSpaceOverview(session, space.code))!.space,
      ],
      [
        "PROJECT",
        space.projectId,
        async () =>
          (await fetchProjectOverview(session, space.projectId))!.project,
      ],
    ] as const) {
      const { modificationDate } = await loadCurrent();
      const description = "<p>Grüße <strong>µm</strong></p>";
      const patch = {
        description: `${description}<script>alert(1)</script>`,
        before: { DESCRIPTION: null },
      };
      expect(await save(kind, permId, patch)).toEqual({ ok: true });
      const saved = await loadCurrent();
      expect(saved.description).toBe(description);
      expect(saved.modificationDate).not.toEqual(modificationDate);
      expect(
        await save(kind, permId, { ...patch, description: "<p>Late</p>" }),
      ).toEqual({
        ok: false,
        propertyConflicts: { DESCRIPTION: description },
      });
      const cleared = {
        description: null,
        before: { DESCRIPTION: description },
      };
      expect(await save(kind, permId, cleared)).toEqual({ ok: true });
      expect((await loadCurrent()).description).toBeUndefined();
      expect(await fetchCanEdit(session, kind, permId)).toBe(true);
    }
  });

  it("shows a refused value at its property", async () => {
    const example = planned.find(
      ({ kind, typeCode }) =>
        kind === "OBJECT" && typeCode === "NLB_QUANTUM_DOT_SAMPLE",
    )!;
    const permId = await create("REFUSED", example);
    const { object, assignments } = await load(permId);
    for (const [dataType, value] of [
      ["CONTROLLEDVOCABULARY", "NO_SUCH_TERM"],
      ["REAL", "not a number"],
      ["OBJECT", "NO-SUCH-OBJECT"],
    ]) {
      const property = assignments.find(
        ({ propertyType }) =>
          propertyType.dataType === dataType && !propertyType.multiValue,
      );
      if (!property) continue;
      const { code } = property.propertyType;
      const result = await save("OBJECT", permId, {
        properties: { [code]: value },
        before: object.properties,
      });
      expect(result).toEqual({
        ok: false,
        propertyErrors: { [code]: expect.any(String) },
      });
    }
    expect((await load(permId)).object.properties).toEqual(object.properties);
  });

  it("removes no links to objects the user cannot see", async () => {
    // Only openBIS 7 has properties with several values.
    const example = planned.find(
      ({ kind, properties }) =>
        kind === "OBJECT" &&
        Object.keys(properties).some((code) =>
          code.endsWith("MEASURED_OBJECTS"),
        ),
    );
    if (!example) return;
    const code = Object.keys(example.properties).find((c) =>
      c.endsWith("MEASURED_OBJECTS"),
    )!;
    const dot = planned.find(
      ({ typeCode }) => typeCode === "NLB_QUANTUM_DOT_SAMPLE",
    )!;
    const [a, b] = [
      await create("LINK_A", withUniqueValues(dot)),
      await create("LINK_B", withUniqueValues(dot)),
    ];
    const permId = await create("LINKS", withUniqueValues(example));
    const valueOf = async () =>
      (await load(permId)).object.properties[code] ?? null;
    const write = async (value: string[] | null) =>
      save("OBJECT", permId, {
        properties: { [code]: value },
        before: { [code]: await valueOf() },
      });
    expect(await write([a, b])).toEqual({ ok: true });

    // An object in the trash is as invisible as one without the right to it.
    const deletion = await callOpenbis(session, "deleteSamples", [
      [dto("sample.id.SamplePermId", { permId: b })],
      dto("sample.delete.SampleDeletionOptions", { reason: "Test" }),
    ]);
    expect(await valueOf()).toEqual([a]);
    const refused = {
      ok: false,
      propertyErrors: {
        [code]: expect.stringMatching(/an object in the trash \(linked on /),
      },
    };
    expect(await write(null)).toEqual(refused);

    await callOpenbis(session, "revertDeletions", [[deletion]]);
    expect(await valueOf()).toEqual(expect.arrayContaining([a, b]));
    expect(await write([a])).toEqual({ ok: true });
    expect(await valueOf()).toEqual([a]);
  });

  it("replaces no single link to an object the user cannot see", async () => {
    const [dot, solution] = [
      "NLB_QUANTUM_DOT_SAMPLE",
      "NLB_PRECURSOR_SOLUTION",
    ].map((type) => planned.find(({ typeCode }) => typeCode === type)!);
    const code = Object.keys(dot.properties).find((c) =>
      c.endsWith("PRECURSOR"),
    )!;
    const [a, b] = [
      await create("SINGLE_A", withUniqueValues(solution)),
      await create("SINGLE_B", withUniqueValues(solution)),
    ];
    const permId = await create("SINGLE", withUniqueValues(dot));
    const valueOf = async () =>
      (await load(permId)).object.properties[code] ?? null;
    const write = async (value: string) =>
      save("OBJECT", permId, {
        properties: { [code]: value },
        before: { [code]: await valueOf() },
      });
    expect(await write(a)).toEqual({ ok: true });

    const deletion = await callOpenbis(session, "deleteSamples", [
      [dto("sample.id.SamplePermId", { permId: a })],
      dto("sample.delete.SampleDeletionOptions", { reason: "Test" }),
    ]);
    expect(await valueOf()).toBeNull();
    expect(await write(b)).toEqual({
      ok: false,
      propertyErrors: {
        // openBIS 20.10 loads no history while a linked object is in the trash.
        [code]: expect.stringMatching(/objects? hidden from you/),
      },
    });

    // Once the object is gone for good, there is nothing left to protect. On
    // 20.10 that breaks the object with the link, so there it is restored.
    const isVersion7 = planned.some(({ properties }) =>
      Object.keys(properties).some((c) => c.endsWith("MEASURED_OBJECTS")),
    );
    await callOpenbis(
      session,
      isVersion7 ? "confirmDeletions" : "revertDeletions",
      [[deletion]],
    );
    expect(await write(b)).toEqual({ ok: true });
    expect(await valueOf()).toBe(b);
  });

  it("finds objects to link", async () => {
    const permId = await create("FIND_ME", {
      ...named,
      properties: {
        ...named.properties,
        [nameCode]: `Needle of ${space.code}`,
      },
    });
    for (const text of [
      `/${space.code}/PROJECT/find_me`,
      `needle ${space.code}`,
      `${space.code} ${named.typeCode} needle`,
      permId,
    ]) {
      const found = await searchLinkableObjects(session, {
        text,
        relation: "parents",
      });
      expect(
        found.map((object) => object.permId),
        text,
      ).toEqual([permId]);
    }
    const ofType = (objectTypeCode: string) =>
      searchLinkableObjects(session, { text: "", objectTypeCode });
    const sameType = await ofType(named.typeCode);
    expect(sameType[0].permId).toBe(permId);
    expect(new Set(sameType.map((o) => o.objectTypeCode))).toEqual(
      new Set([named.typeCode]),
    );
    expect(await ofType("NO_SUCH_TYPE")).toEqual([]);
    const last = await searchLinkableObjects(session, {
      text: "",
      relation: "children",
    });
    expect(last[0].permId).toBe(permId);
    expect(last.length).toBeLessThanOrEqual(50);
  });

  it("adds comments to every kind of entity", async () => {
    const withComments = (kind: PlannedEntity["kind"]) =>
      withUniqueValues(
        planned.find(
          (entity) =>
            entity.kind === kind &&
            Object.keys(entity.properties).some((c) =>
              c.endsWith("XMLCOMMENTS"),
            ),
        )!,
      );
    const text = 'if a < b && c > "d":\n  µm 🙂 </root>';
    const { userId } = await fetchSessionUser(session);
    const object = await create("COMMENTS", withComments("OBJECT"));
    for (const [kind, permId, loadCurrent] of [
      ["OBJECT", object, async () => (await load(object)).object],
      ...(await Promise.all(
        [
          ["COLLECTION", await create("COMMENTED", withComments("COLLECTION"))],
          [
            "DATASET",
            await create(
              "COMMENTED",
              withComments("DATASET"),
              `/${space.code}/PROJECT/COMMENTS`,
            ),
          ],
        ].map(
          ([kind, permId]) =>
            [
              kind as CommentableKind,
              permId,
              async () =>
                kind === "DATASET"
                  ? (await fetchDatasetOverview(session, permId))!.dataset
                  : (await fetchCollectionOverview(session, permId))!
                      .collection,
            ] as const,
        ),
      )),
    ] as const) {
      const before = await loadCurrent();
      const code = Object.keys(before.properties).find((c) =>
        c.endsWith("XMLCOMMENTS"),
      )!;
      const log = String(before.properties[code]);

      const result = await addComment(session, kind, permId, text);
      const after = await loadCurrent();
      expect(result, kind).toEqual({
        ok: true,
        modificationDate: after.modificationDate.getTime(),
      });
      const { [code]: newLog, ...others } = after.properties;
      expect({ ...others, [code]: log }).toEqual(before.properties);
      // The old comments are the same, character by character.
      const end = log.lastIndexOf("</root>");
      expect(String(newLog).slice(0, end)).toBe(log.slice(0, end));
      expect(parseCommentLog(newLog)?.at(-1)).toMatchObject({ userId, text });
    }

    expect(await fetchPersons(session, [userId, "no-such-user"])).toMatchObject(
      [{ userId }],
    );
    expect(await addComment(session, "OBJECT", "NO-SUCH", text)).toMatchObject({
      ok: false,
      error: expect.stringMatching(/no longer exists/),
    });
  });

  it("knows the installation", async () => {
    expect(await fetchInstanceId(session)).toMatch(/^https?:\S+ \d{12,}$/);
  });
});
