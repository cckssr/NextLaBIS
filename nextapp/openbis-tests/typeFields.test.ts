import { afterAll, beforeAll, expect, it } from "vitest";

import { NO_ANSWERS, toTypeFields } from "@/lib/masterdata/typeFields";
import type { TypeField, TypeFieldPatch } from "@/lib/masterdata/typeFields";
import {
  countEntities,
  fetchEntityTypeDetails,
} from "@/lib/openbis/fetchTypeDefinitions";
import { getServerCapabilities } from "@/lib/openbis/getServerCapabilities";
import { callOpenbis, dto, type OpenbisSession } from "@/lib/openbis/rpc";
import { sendTypeFields } from "@/lib/openbis/sendTypeFields";
import type { PropertyDataType } from "@/lib/properties/model";
import { connect } from "./connection";
import { createTestSpace, mayWrite, type TestSpace } from "./testSpace";

const stamp = Date.now();
const TYPE = `NLB_TEST_${stamp}`;
const TEXT = `NLB_TEXT_${stamp}`;
const NUMBER = `NLB_NUMBER_${stamp}`;
const DAY = `NLB_DAY_${stamp}`;
/** Only on openBIS 7. */
const LIST = `NLB_LIST_${stamp}`;

/** They change only types and objects of their own. */
const writes = it.runIf(mayWrite);

let session: OpenbisSession;
let is7: boolean;
let space: TestSpace;

const toTypeId = (code: string) =>
  dto("entitytype.id.EntityTypePermId", { permId: code, entityKind: "SAMPLE" });

async function load(code = TYPE) {
  const details = await fetchEntityTypeDetails(session, "OBJECT", code);
  return details!.assignments;
}
const loadFields = async (code = TYPE) => toTypeFields(await load(code));

const toField = (code: string, more: Partial<TypeField> = {}): TypeField => ({
  code,
  section: "",
  mandatory: false,
  showInEditView: true,
  unique: false,
  pattern: "",
  patternType: "NONE",
  ...more,
});

/** Saves a list on top of what is stored now. */
const save = async (
  fields: TypeField[],
  answers: Partial<TypeFieldPatch["answers"]> = {},
) =>
  sendTypeFields(session, "OBJECT", TYPE, {
    base: await loadFields(),
    fields,
    answers: { ...NO_ANSWERS, ...answers },
  });

beforeAll(async () => {
  if (!mayWrite) return;
  session = await connect();
  is7 = (await getServerCapabilities(session)).majorVersion === 7;
  space = await createTestSpace(session, "TYPES");
  const types: (readonly [string, PropertyDataType])[] = [
    [TEXT, "VARCHAR"],
    [NUMBER, "INTEGER"],
    [DAY, "DATE"],
    ...(is7 ? ([[LIST, "ARRAY_INTEGER"]] as const) : []),
  ];
  await callOpenbis(session, "createPropertyTypes", [
    types.map(([code, dataType]) =>
      dto("property.create.PropertyTypeCreation", {
        code,
        label: code,
        description: "Test",
        dataType,
      }),
    ),
  ]);
  await callOpenbis(session, "createSampleTypes", [
    [dto("sample.create.SampleTypeCreation", { code: TYPE })],
  ]);
  await save([toField(TEXT), toField(NUMBER)]);
  await callOpenbis(session, "createSamples", [
    ["12", "13", null].map((text, index) =>
      dto("sample.create.SampleCreation", {
        typeId: toTypeId(TYPE),
        spaceId: dto("space.id.SpacePermId", { permId: space.code }),
        code: `O${index}`,
        properties: text ? { [TEXT]: text } : {},
      }),
    ),
  ]);
});

afterAll(async () => {
  if (!mayWrite) return;
  await space?.remove();
  const reason = { reason: "Test of NextLaBIS" };
  await callOpenbis(session, "deleteSampleTypes", [
    [toTypeId(TYPE)],
    dto("sample.delete.SampleTypeDeletionOptions", reason),
  ]);
  await callOpenbis(session, "deletePropertyTypes", [
    [TEXT, NUMBER, DAY, ...(is7 ? [LIST] : [])].map((permId) =>
      dto("property.id.PropertyTypePermId", { permId }),
    ),
    dto("property.delete.PropertyTypeDeletionOptions", reason),
  ]);
  await callOpenbis(session, "logout");
});

writes("saves the order, sections, and settings", async () => {
  const fields = [
    toField(NUMBER),
    toField(TEXT, { section: "Värme", showInEditView: false }),
    toField(DAY, { section: "Värme", unique: is7 }),
  ];
  expect(await save(fields)).toEqual({ ok: true });
  expect(await loadFields()).toEqual(fields);
});

writes("makes a property unique only without values", async () => {
  if (!is7) return;
  const fields = await loadFields();
  const change = (code: string, unique: boolean) =>
    save(fields.map((f) => (f.code === code ? { ...f, unique } : f)));
  expect(await change(TEXT, true)).toMatchObject({
    ok: false,
    fieldErrors: { [TEXT]: expect.any(String) },
  });
  expect(await change(DAY, false)).toEqual({ ok: true });
  expect((await loadFields()).some(({ unique }) => unique)).toBe(false);
});

writes("counts values, and asks before it deletes them", async () => {
  const properties = (await load()).map((a) => a.propertyType);
  const counts = await Promise.all(
    properties.map((type) => countEntities(session, "OBJECT", TYPE, type)),
  );
  expect(
    Object.fromEntries(properties.map(({ code }, i) => [code, counts[i]])),
  ).toEqual({ [TEXT]: 2, [NUMBER]: 0, [DAY]: 0 });

  const before = await loadFields();
  expect(await save([toField(NUMBER)])).toEqual({
    ok: false,
    questions: { valuesToDelete: { [TEXT]: 2 }, missingValues: {} },
  });
  expect(await loadFields()).toEqual(before);
});

writes("asks for values before a property becomes mandatory", async () => {
  const fields = [toField(TEXT, { mandatory: true }), toField(NUMBER)];
  expect(await save(fields)).toEqual({
    ok: false,
    questions: { valuesToDelete: {}, missingValues: { [TEXT]: 1 } },
  });
  expect(await save(fields, { initialValues: { [TEXT]: "14" } })).toEqual({
    ok: true,
  });
  const [text] = await load();
  expect(await countEntities(session, "OBJECT", TYPE, text.propertyType)).toBe(
    3,
  );
});

writes("tells at which property a value is wrong", async () => {
  const fields = [
    toField(TEXT, { mandatory: true }),
    toField(NUMBER, { mandatory: true }),
  ];
  const answers = { initialValues: { [NUMBER]: "many" } };
  expect(await save(fields, answers)).toMatchObject({
    ok: false,
    fieldErrors: { [NUMBER]: expect.stringContaining("improper format") },
  });
  if (!is7) return;
  const withPattern = (patternType: "PATTERN" | "RANGES", pattern: string) =>
    save([toField(TEXT, { mandatory: true, patternType, pattern })]);
  for (const [type, pattern, text] of [
    ["PATTERN", "[a-z]+", /which does not fit/],
    ["PATTERN", "[a-z", /cannot read it/],
    ["RANGES", "x-y", /cannot read it/],
  ] as const)
    expect(await withPattern(type, pattern)).toMatchObject({
      ok: false,
      fieldErrors: { [TEXT]: expect.stringMatching(text) },
    });
  expect(
    await save([
      toField(TEXT, {
        mandatory: true,
        patternType: "RANGES",
        pattern: "1-20",
      }),
    ]),
  ).toEqual({ ok: true });
  expect((await loadFields())[0]).toMatchObject({ pattern: "1-20" });
});

writes(
  "says what is wrong with values, and with those nobody can enter",
  async () => {
    if (!is7) return;
    const [TEXT_FIELD, ...others] = await loadFields();
    expect(
      await save([
        { ...TEXT_FIELD, patternType: "VALUES", pattern: '"12", 13' },
        ...others,
      ]),
    ).toMatchObject({
      ok: false,
      fieldErrors: { [TEXT]: expect.stringMatching(/cannot read it/) },
    });
    expect(
      await save([
        TEXT_FIELD,
        toField(NUMBER, { mandatory: true, unique: true }),
      ]),
    ).toMatchObject({
      ok: false,
      fieldErrors: { [NUMBER]: expect.stringContaining("3 entities") },
    });
  },
);

writes(
  "removes a property with its values, but nothing that was not confirmed",
  async () => {
    const confirmed = { deleteValuesOf: [TEXT] };
    // The rest of the list fails, so the values have to stay.
    expect(await save([toField("NO_SUCH_PROPERTY")], confirmed)).toMatchObject({
      ok: false,
    });
    expect((await loadFields()).map(({ code }) => code)).toContain(TEXT);

    expect(await save([toField(DAY)], confirmed)).toEqual({ ok: true });
    expect(await loadFields()).toEqual([toField(DAY)]);
  },
);

writes("asks about arrays, whose values openBIS cannot count", async () => {
  if (!is7) return;
  const fields = [toField(DAY), toField(LIST)];
  expect(await save(fields)).toEqual({ ok: true });
  await callOpenbis(session, "createSamples", [
    [
      dto("sample.create.SampleCreation", {
        typeId: toTypeId(TYPE),
        spaceId: dto("space.id.SpacePermId", { permId: space.code }),
        code: "LIST",
        properties: { [LIST]: [1, 2] },
      }),
    ],
  ]);
  const mandatory = [toField(DAY), toField(LIST, { mandatory: true })];
  expect(await save(mandatory)).toEqual({
    ok: false,
    questions: { valuesToDelete: {}, missingValues: { [LIST]: 3 } },
  });
  expect(await save(mandatory, { initialValues: { [LIST]: "[3]" } })).toEqual({
    ok: true,
  });
  expect(await save([toField(DAY)])).toEqual({
    ok: false,
    questions: { valuesToDelete: { [LIST]: 4 }, missingValues: {} },
  });
  expect(await save([toField(DAY)], { deleteValuesOf: [LIST] })).toEqual({
    ok: true,
  });
});

writes("does not undo what someone else changed", async () => {
  const result = await sendTypeFields(session, "OBJECT", TYPE, {
    base: [toField(NUMBER)],
    fields: [],
    answers: NO_ANSWERS,
  });
  expect(result).toMatchObject({
    ok: false,
    formError: expect.stringContaining("Someone else"),
  });
});

writes("knows which properties of the ELN cannot be changed", async () => {
  const assignments = await load("SUPPLIER");
  const internal = assignments.find((a) => a.managedInternally);
  expect(internal).toBeDefined();
  const base = toTypeFields(assignments);
  const fields = base.map((field) =>
    field.code === internal?.propertyType.code
      ? { ...field, showInEditView: !field.showInEditView }
      : field,
  );
  expect(
    await sendTypeFields(session, "OBJECT", "SUPPLIER", {
      base,
      fields,
      answers: NO_ANSWERS,
    }),
  ).toEqual({
    ok: false,
    formError: "You do not have the right to make this change.",
  });
});

/** A type of its own, because the change depends on its entities. */
async function withOwnType(
  name: string,
  run: (
    code: string,
    change: (
      fields: TypeField[],
      answers?: Partial<TypeFieldPatch["answers"]>,
    ) => ReturnType<typeof sendTypeFields>,
    createObject: (text: string | null) => Promise<unknown>,
  ) => Promise<void>,
) {
  const code = `NLB_${name}_${stamp}`;
  const text = `${code}_TEXT`;
  await callOpenbis(session, "createPropertyTypes", [
    [
      dto("property.create.PropertyTypeCreation", {
        code: text,
        label: text,
        description: "Test",
        dataType: "VARCHAR",
      }),
    ],
  ]);
  await callOpenbis(session, "createSampleTypes", [
    [dto("sample.create.SampleTypeCreation", { code })],
  ]);
  const ownSpace = await createTestSpace(session, name);
  let count = 0;
  try {
    await run(
      text,
      async (fields, answers = {}) =>
        sendTypeFields(session, "OBJECT", code, {
          base: await loadFields(code),
          fields,
          answers: { ...NO_ANSWERS, ...answers },
        }),
      async (value) => {
        const [id] = await callOpenbis<unknown[]>(session, "createSamples", [
          [
            dto("sample.create.SampleCreation", {
              typeId: toTypeId(code),
              spaceId: dto("space.id.SpacePermId", { permId: ownSpace.code }),
              code: `O${count++}`,
              properties: value ? { [text]: value } : {},
            }),
          ],
        ]);
        return id;
      },
    );
  } finally {
    await ownSpace.remove();
    const reason = { reason: "Test of NextLaBIS" };
    await callOpenbis(session, "deleteSampleTypes", [
      [toTypeId(code)],
      dto("sample.delete.SampleTypeDeletionOptions", reason),
    ]);
    await callOpenbis(session, "deletePropertyTypes", [
      [dto("property.id.PropertyTypePermId", { permId: text })],
      dto("property.delete.PropertyTypeDeletionOptions", reason),
    ]);
  }
}

writes("asks before entities in the trash lose values", async () => {
  await withOwnType("TRASH", async (text, change, createObject) => {
    await change([toField(text)]);
    const id = await createObject("a");
    const deletion = await callOpenbis(session, "deleteSamples", [
      [id],
      dto("sample.delete.SampleDeletionOptions", { reason: "Test" }),
    ]);
    expect(await change([])).toEqual({
      ok: false,
      questions: {
        valuesToDelete: {},
        missingValues: {},
        trash: { entityCount: 1, codes: [text] },
      },
    });
    expect(await change([], { ignoresTrash: true })).toEqual({ ok: true });
    // It would block its space.
    await callOpenbis(session, "revertDeletions", [[deletion]]);
  });
});

writes("makes a new property mandatory together with a pattern", async () => {
  if (!is7) return;
  await withOwnType("PATTERN", async (text, change) => {
    const field = toField(text, {
      mandatory: true,
      patternType: "PATTERN",
      pattern: "[a-z]+",
    });
    expect(await change([field])).toEqual({ ok: true });
  });
});
