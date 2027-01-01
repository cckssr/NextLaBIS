import { expect, it } from "vitest";

import { getEntityTypeMock, saveTypeFieldsMock } from "./mockProvider";
import { parseTypeFieldPatch } from "./parseTypeFieldPatch";
import {
  findImpossibleValues,
  findQuestions,
  NO_ANSWERS,
  toTypeFields,
  TYPE_CHANGED_ERROR,
  type TypeField,
} from "./typeFields";

const field = (code: string, more: Partial<TypeField> = {}): TypeField => ({
  code,
  section: "",
  mandatory: false,
  showInEditView: true,
  unique: false,
  pattern: "",
  patternType: "NONE",
  ...more,
});

it("asks about values that get lost, and entities that lack one", async () => {
  const patch = {
    base: [field("GONE"), field("EMPTY"), field("SOME"), field("FULL")],
    fields: [
      field("SOME", { mandatory: true }),
      field("FULL", { mandatory: true }),
      field("NEW", { mandatory: true }),
    ],
    answers: NO_ANSWERS,
  };
  const values: Record<string, number> = {
    GONE: 2,
    EMPTY: 0,
    SOME: 3,
    FULL: 5,
  };
  const ask = (answers = NO_ANSWERS) =>
    findQuestions(
      { ...patch, answers },
      5,
      (code) => values[code],
      () => 0,
    );
  expect(await ask()).toEqual({
    valuesToDelete: { GONE: 2 },
    missingValues: { SOME: 2, NEW: 5 },
  });
  expect(
    await ask({
      ...NO_ANSWERS,
      deleteValuesOf: ["GONE"],
      initialValues: { SOME: "a", NEW: "b" },
    }),
  ).toBeNull();
  // Unknown: openBIS has to say it.
  expect(
    await findQuestions(
      { ...patch, fields: [] },
      5,
      () => null,
      () => 0,
    ),
  ).toBeNull();
});

it("asks about the trash only if something there loses a value", async () => {
  const base = [field("A"), field("B")];
  const ask = (fields: TypeField[], ignoresTrash = false) =>
    findQuestions(
      { base, fields, answers: { ...NO_ANSWERS, ignoresTrash } },
      0,
      () => 0,
      () => 2,
    );
  const unique = [field("B", { unique: true })];
  expect(await ask(unique)).toEqual({
    valuesToDelete: {},
    missingValues: {},
    trash: { entityCount: 2, codes: ["A", "B"] },
  });
  expect(await ask(unique, true)).toBeNull();
  expect(
    await ask([...base, field("NEW", { mandatory: true, unique: true })]),
  ).toBeNull();
});

it("knows that one value for all is not unique", () => {
  const fields = [field("A", { mandatory: true, unique: true })];
  const find = (count: number) =>
    findImpossibleValues(
      { base: [], fields, answers: NO_ANSWERS },
      { valuesToDelete: {}, missingValues: { A: count } },
    );
  expect(find(1)).toEqual({});
  expect(find(2)).toEqual({ A: expect.stringContaining("2 entities") });
});

it("keeps a change of a mock type, and refuses one that is based on less", async () => {
  const load = () =>
    toTypeFields(getEntityTypeMock("OBJECT", "XRD")!.assignments);
  const base = load();
  const removed = base.find(({ mandatory }) => mandatory)!;
  const patch = {
    base,
    fields: base.filter((f) => f !== removed),
    answers: NO_ANSWERS,
  };
  expect(await saveTypeFieldsMock("OBJECT", "XRD", patch)).toMatchObject({
    questions: { valuesToDelete: { [removed.code]: expect.any(Number) } },
  });
  const answers = { ...NO_ANSWERS, deleteValuesOf: [removed.code] };
  expect(
    await saveTypeFieldsMock("OBJECT", "XRD", { ...patch, answers }),
  ).toEqual({ ok: true });
  expect(load()).toEqual(patch.fields);
  expect(await saveTypeFieldsMock("OBJECT", "XRD", patch)).toEqual({
    ok: false,
    formError: TYPE_CHANGED_ERROR,
  });
});

it("reads only a complete patch", () => {
  const patch = { base: [field("A")], fields: [], answers: NO_ANSWERS };
  expect(parseTypeFieldPatch(patch)).toEqual(patch);
  for (const wrong of [
    null,
    { ...patch, answers: undefined },
    { ...patch, fields: [field("A"), field("A")] },
    { ...patch, fields: [{ ...field("A"), patternType: "SCRIPT" }] },
    { ...patch, answers: { ...NO_ANSWERS, initialValues: { A: 1 } } },
  ])
    expect(parseTypeFieldPatch(wrong)).toBeNull();
});
