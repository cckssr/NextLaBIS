import { afterAll, beforeAll, expect, it } from "vitest";

import { NO_ANSWERS } from "@/lib/masterdata/typeFields";
import {
  EMPTY_ENTITY_TYPE,
  EMPTY_PROPERTY_TYPE,
} from "@/lib/masterdata/typeSettings";
import {
  EMPTY_VOCABULARY,
  toTermSettings,
  VOCABULARY_CHANGED_ERROR,
  type TermSettings,
} from "@/lib/masterdata/vocabulary";
import { callOpenbis, dto, type OpenbisSession } from "@/lib/openbis/rpc";
import { sendTypeFields } from "@/lib/openbis/sendTypeFields";
import {
  sendEntityTypeDeletion,
  sendNewEntityType,
  sendNewPropertyType,
  sendPropertyTypeDeletion,
  toTypeFailure,
} from "@/lib/openbis/sendTypeSettings";
import {
  fetchVocabulary,
  fetchVocabularyList,
  sendNewVocabulary,
  sendTerms,
  sendVocabularyDeletion,
  sendVocabularySettings,
} from "@/lib/openbis/vocabularies";
import { connect } from "./connection";
import { createTestSpace, mayWrite, type TestSpace } from "./testSpace";

const stamp = Date.now();
const code = (name: string) => `NLB_VOC_${name}_${stamp}`;

/** They change only vocabularies, types, and objects of their own. */
const writes = it.runIf(mayWrite);

let session: OpenbisSession;
let space: TestSpace;

const term = (
  termCode: string,
  more: Partial<TermSettings> = {},
): TermSettings => ({
  code: termCode,
  label: "",
  description: "",
  official: true,
  ...more,
});

const loadTerms = async (name: string) =>
  (await fetchVocabulary(session, code(name)))!.terms.map(toTermSettings);

/** Saves the terms that the user wants instead of the stored ones. */
const save = async (
  name: string,
  terms: TermSettings[],
  replacements: Record<string, string> = {},
) =>
  sendTerms(session, code(name), {
    base: await loadTerms(name),
    terms,
    replacements,
  });

beforeAll(async () => {
  session = await connect();
  if (mayWrite) space = await createTestSpace(session, "VOCABULARIES");
});

afterAll(async () => {
  if (mayWrite) await space?.remove();
});

it("lists all vocabularies and where they are used", async () => {
  const vocabularies = await fetchVocabularyList(session);
  const used = vocabularies.find(({ usageCount }) => usageCount > 0)!;
  const details = (await fetchVocabulary(session, used.code))!;
  expect(details.usedIn).toHaveLength(used.usageCount);
  expect(details.terms).toHaveLength(used.termCount);
  expect(details.isInternal).toBe(used.isInternal);
  expect(await fetchVocabulary(session, "NLB_MISSING")).toBeNull();
});

writes("creates, changes, and deletes a vocabulary", async () => {
  const settings = {
    code: code("SETTINGS"),
    description: "Test",
    urlTemplate: "https://example.org/${term}",
  };
  await sendNewVocabulary(session, settings);
  expect(await fetchVocabulary(session, settings.code)).toEqual({
    ...settings,
    isInternal: false,
    terms: [],
    usedIn: [],
  });
  const again = await sendNewVocabulary(session, settings).catch(toTypeFailure);
  expect(again).toHaveProperty("fieldErrors.code");
  await sendVocabularySettings(session, {
    ...settings,
    description: "",
    urlTemplate: "",
  });
  expect(await fetchVocabulary(session, settings.code)).toMatchObject({
    description: "",
    urlTemplate: "",
  });
  await sendVocabularyDeletion(session, settings.code);
  expect(await fetchVocabulary(session, settings.code)).toBeNull();
});

writes("creates a vocabulary with its terms, or nothing", async () => {
  const settings = { ...EMPTY_VOCABULARY, code: code("FULL") };
  const terms = [term("C", { label: "See" }), term("A:1"), term("B")];
  await expect(
    sendNewVocabulary(session, settings, [...terms, term("C")]),
  ).rejects.toThrow();
  expect(await fetchVocabulary(session, settings.code)).toBeNull();
  await sendNewVocabulary(session, settings, terms);
  expect(await loadTerms("FULL")).toEqual(terms);
  await sendVocabularyDeletion(session, settings.code);
});

writes("saves terms in the order of the user", async () => {
  await sendNewVocabulary(session, {
    ...EMPTY_VOCABULARY,
    code: code("TERMS"),
  });
  const first = [
    term("C", { label: "See" }),
    term("A:1", { description: "First" }),
    term("B", { official: false }),
  ];
  expect(await save("TERMS", first)).toEqual({ ok: true });
  expect(await loadTerms("TERMS")).toEqual(first);
  const [{ added }] = (await fetchVocabulary(session, code("TERMS")))!.terms;
  expect(added?.by?.userId).toBe(process.env.OPENBIS_TEST_USER);
  expect(Math.abs(added!.at.getTime() - Date.now())).toBeLessThan(300_000);

  // New, changed, approved, moved, and removed at once.
  const second = [
    term("D"),
    term("B"),
    term("E", { label: "New" }),
    term("C", { description: "Third" }),
  ];
  expect(await save("TERMS", second)).toEqual({ ok: true });
  expect(await loadTerms("TERMS")).toEqual(second);
  expect(await save("TERMS", second.toReversed())).toEqual({ ok: true });
  expect(await loadTerms("TERMS")).toEqual(second.toReversed());

  const many = Array.from({ length: 200 }, (_, index) => term(`T_${index}`));
  expect(await save("TERMS", [...many, ...second])).toEqual({ ok: true });
  expect(await loadTerms("TERMS")).toEqual([...many, ...second]);

  expect(
    await sendTerms(session, code("TERMS"), {
      base: first,
      terms: [],
      replacements: {},
    }),
  ).toEqual({ ok: false, formError: VOCABULARY_CHANGED_ERROR });
  await sendVocabularyDeletion(session, code("TERMS"));
});

writes("replaces a term that an object has", async () => {
  const name = code("USED");
  await sendNewVocabulary(session, { ...EMPTY_VOCABULARY, code: name });
  await save("USED", [term("OLD"), term("FREE"), term("NEW")]);
  await sendNewPropertyType(session, {
    ...EMPTY_PROPERTY_TYPE,
    code: name,
    label: "Used",
    description: "Test",
    dataType: "CONTROLLEDVOCABULARY",
    vocabularyCode: name,
  });
  await sendNewEntityType(session, "OBJECT", {
    ...EMPTY_ENTITY_TYPE,
    code: name,
    generatedCodePrefix: "V",
  });
  await sendTypeFields(session, "OBJECT", name, {
    base: [],
    fields: [
      {
        code: name,
        section: "",
        mandatory: false,
        showInEditView: true,
        unique: false,
        pattern: "",
        patternType: "NONE",
      },
    ],
    answers: NO_ANSWERS,
  });
  const [{ permId }] = await callOpenbis<{ permId: string }[]>(
    session,
    "createSamples",
    [
      [
        dto("sample.create.SampleCreation", {
          typeId: dto("entitytype.id.EntityTypePermId", {
            permId: name,
            entityKind: "SAMPLE",
          }),
          spaceId: dto("space.id.SpacePermId", { permId: space.code }),
          code: name,
          properties: { [name]: "OLD" },
        }),
      ],
    ],
  );

  const inUse = await sendVocabularyDeletion(session, name).catch(
    toTypeFailure,
  );
  expect(inUse).toHaveProperty("formError", expect.stringMatching(/in use/));
  // Only the used one is asked for, and nothing has changed yet.
  await expect
    .poll(() => save("USED", [term("NEW")]), { timeout: 15_000 })
    .toEqual({ ok: false, usedTerms: { OLD: 1 } });
  expect(await loadTerms("USED")).toHaveLength(3);
  expect(
    await save("USED", [term("BEST"), term("NEW")], { OLD: "BEST" }),
  ).toEqual({ ok: true });
  const samples = await callOpenbis<
    Record<string, { properties: Record<string, string> }>
  >(session, "getSamples", [
    [dto("sample.id.SamplePermId", { permId })],
    dto("sample.fetchoptions.SampleFetchOptions", {
      properties: dto("property.fetchoptions.PropertyFetchOptions"),
    }),
  ]);
  expect(samples[permId].properties[name]).toBe("BEST");

  // Nobody can replace it in the trash.
  const deletion = await callOpenbis(session, "deleteSamples", [
    [dto("sample.id.SamplePermId", { permId })],
    dto("sample.delete.SampleDeletionOptions", { reason: "Test" }),
  ]);
  expect(await save("USED", [term("NEW")])).toEqual({
    ok: false,
    formError: expect.stringContaining("trash"),
  });
  expect(await save("USED", [term("NEW")], { BEST: "NEW" })).toEqual({
    ok: false,
    formError: expect.stringContaining("trash"),
  });
  await callOpenbis(session, "confirmDeletions", [[deletion]]);
  await sendEntityTypeDeletion(session, "OBJECT", name);
  await sendPropertyTypeDeletion(session, name);
  await sendVocabularyDeletion(session, name);
});

writes("adds own terms to a vocabulary of openBIS", async () => {
  const internal = (await fetchVocabularyList(session)).find(
    ({ isInternal, termCount }) => isInternal && termCount > 1,
  )!;
  const load = async () => (await fetchVocabulary(session, internal.code))!;
  const before = (await load()).terms.map(toTermSettings);
  expect((await load()).terms.some(({ isInternal }) => isInternal)).toBe(true);
  const own = term(`NLB_${stamp}`, { label: "Own" });
  const terms = [before[0], own, ...before.slice(1)];
  const send = (base: TermSettings[], wanted: TermSettings[]) =>
    sendTerms(session, internal.code, {
      base,
      terms: wanted,
      replacements: {},
    });
  expect(await send(before, terms)).toEqual({ ok: true });
  expect((await load()).terms.map(toTermSettings)).toEqual(terms);
  expect(await send(terms, before)).toEqual({ ok: true });
  expect((await load()).terms.map(toTermSettings)).toEqual(before);
});
