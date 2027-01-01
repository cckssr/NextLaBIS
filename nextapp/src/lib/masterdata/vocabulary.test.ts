import { describe, expect, it } from "vitest";

import {
  changeVocabularyMock,
  createPropertyTypeMock,
  createVocabularyMock,
  deleteVocabularyMock,
  getPropertyTypeMock,
  getTypeChoicesMock,
  getVocabulariesMock,
  getVocabularyMock,
  saveTermsMock,
} from "./mockProvider";
import { EMPTY_PROPERTY_TYPE } from "./typeSettings";
import {
  applyTermRows,
  checkVocabulary,
  EMPTY_VOCABULARY,
  findTermErrors,
  parseNewVocabulary,
  parseTermPatch,
  parseTermRows,
  parseVocabulary,
  planTermMoves,
  toTerm,
  toTermSettings,
  toTermUrl,
  type TermSettings,
} from "./vocabulary";

const term = (
  code: string,
  more: Partial<TermSettings> = {},
): TermSettings => ({
  code,
  label: "",
  description: "",
  official: true,
  ...more,
});

/** What openBIS does with the moves, one after the other. */
function applyMoves(from: string[], moves: ReturnType<typeof planTermMoves>) {
  const order = [...from];
  for (const { code, after } of moves) {
    order.splice(order.indexOf(code), 1);
    order.splice(after === null ? 0 : order.indexOf(after) + 1, 0, code);
  }
  return order;
}

describe("findTermErrors", () => {
  it("finds what openBIS would refuse", () => {
    expect(
      findTermErrors([
        term("A:1"),
        term("A:1"),
        term(""),
        term("A B"),
        term("OK", { label: "x".repeat(129) }),
        term("X".repeat(51)),
      ]),
    ).toEqual([
      {},
      { code: "This code is taken already" },
      { code: "Required" },
      { code: expect.stringContaining("letters") },
      { label: "Use at most 128 characters" },
      { code: "Use at most 50 characters" },
    ]);
  });
});

describe("checkVocabulary", () => {
  const settings = { ...EMPTY_VOCABULARY, code: "HAZARDS" };

  it("needs the place of the code in an address", () => {
    expect(checkVocabulary(settings)).toEqual({});
    expect(
      checkVocabulary({ ...settings, urlTemplate: "https://a.org/${term}" }),
    ).toEqual({});
    for (const urlTemplate of ["https://a.org", "javascript:${term}"])
      expect(checkVocabulary({ ...settings, urlTemplate })).toHaveProperty(
        "urlTemplate",
      );
  });
});

describe("toTermUrl", () => {
  it("leads only to websites", () => {
    expect(toTermUrl("https://a.org/?q=${term}", "A:1")).toBe(
      "https://a.org/?q=A%3A1",
    );
    expect(toTermUrl("javascript:alert(${term})", "1")).toBeNull();
  });
});

describe("parseTermRows", () => {
  it("reads code, label, and description, or only names", () => {
    const text = "h225\tFlammable\tLiquid\r\n\r\nDiethyl ether\nH301";
    expect(parseTermRows(text).map(toTerm)).toEqual([
      term("H225", { label: "Flammable", description: "Liquid" }),
      term("DIETHYL_ETHER", { label: "Diethyl ether" }),
      term("H301"),
    ]);
  });
});

describe("applyTermRows", () => {
  const stored = (code: string, more = {}) => ({
    ...term(code, { label: "Old", description: "Old" }),
    isInternal: false,
    isRemoved: false,
    ...more,
  });

  it("changes terms that exist, without the names of the columns", () => {
    const terms = [
      stored("A"),
      stored("B", { isRemoved: true }),
      stored("C", { isInternal: true }),
      stored("D"),
    ];
    const rows = parseTermRows("Code\tLabel\nA\tNew\nb\nC\tNew\nE\tNew");
    const { terms: changed, added } = applyTermRows(terms, rows);
    expect(changed).toEqual([
      { ...terms[0], label: "New" },
      stored("B"),
      terms[2],
      terms[3],
    ]);
    // It is the same object, so its row does not render again.
    expect(changed[3]).toBe(terms[3]);
    expect(added.map(toTerm)).toEqual([term("E", { label: "New" })]);
  });
});

describe("planTermMoves", () => {
  it("moves only what left its place", () => {
    expect(planTermMoves(["A", "B", "C"], ["A", "B", "C"])).toEqual([]);
    expect(planTermMoves(["A", "B", "C", "D"], ["B", "C", "D", "A"])).toEqual([
      { code: "A", after: "D" },
    ]);
  });

  it("leads to the new order", () => {
    const from = ["A", "B", "C", "D", "E", "F"];
    for (const order of ["FEDCBA", "BADCFE", "CABFDE", "AFBECD"]) {
      const to = order.split("");
      expect(applyMoves(from, planTermMoves(from, to))).toEqual(to);
      // "B" and "D" belong to openBIS and keep their order here.
      if (to.indexOf("B") < to.indexOf("D"))
        expect(applyMoves(from, planTermMoves(from, to, ["B", "D"]))).toEqual(
          to,
        );
    }
  });

  it("leaves removed terms out", () => {
    expect(planTermMoves(["A", "B", "C"], ["A", "C"])).toEqual([]);
  });
});

describe("requests", () => {
  it("takes only complete ones", () => {
    const patch = { base: [], terms: [term("A")], replacements: { B: "A" } };
    expect(parseTermPatch(patch)).toEqual(patch);
    expect(parseTermPatch({ ...patch, terms: [{ code: "A" }] })).toBeNull();
    expect(parseTermPatch({ ...patch, replacements: { B: 1 } })).toBeNull();
    expect(parseVocabulary(EMPTY_VOCABULARY)).toEqual(EMPTY_VOCABULARY);
    expect(parseVocabulary({ code: "A" })).toBeNull();
    const body = { settings: EMPTY_VOCABULARY, terms: [term("A")] };
    expect(parseNewVocabulary(body)).toEqual(body);
    expect(parseNewVocabulary({ ...body, terms: undefined })).toBeNull();
  });
});

describe("mock vocabularies", () => {
  it("live until the server restarts", async () => {
    const settings = { ...EMPTY_VOCABULARY, code: "TEST_HAZARDS" };
    expect(createVocabularyMock(settings)).toMatchObject({ ok: true });
    expect(createVocabularyMock(settings)).toHaveProperty("fieldErrors.code");
    changeVocabularyMock({ ...settings, description: "New" });
    const terms = [term("B"), term("A")];
    expect(
      await saveTermsMock(settings.code, { base: [], terms, replacements: {} }),
    ).toEqual({ ok: true });
    expect(getVocabularyMock(settings.code)).toMatchObject({
      description: "New",
      terms,
    });
    // Somebody else was faster.
    expect(
      await saveTermsMock(settings.code, { base: [], terms, replacements: {} }),
    ).toHaveProperty("formError");

    expect(
      getTypeChoicesMock().vocabularies.some((v) => v.code === settings.code),
    ).toBe(true);
    createPropertyTypeMock({
      ...EMPTY_PROPERTY_TYPE,
      code: "TEST_HAZARD",
      label: "Hazard",
      description: "Test",
      dataType: "CONTROLLEDVOCABULARY",
      vocabularyCode: settings.code,
    });
    expect(
      getPropertyTypeMock("TEST_HAZARD")?.propertyType.vocabularyTerms,
    ).toHaveLength(2);
    expect(deleteVocabularyMock(settings.code).ok).toBe(false);
  });

  it("replaces a term that entities have", async () => {
    for (const { code } of getVocabulariesMock()) {
      const { terms } = getVocabularyMock(code)!;
      if (terms.length < 2) continue;
      const base = terms.map(toTermSettings);
      const patch = { base, terms: base.slice(0, 1), replacements: {} };
      const result = await saveTermsMock(code, patch);
      if (result.ok || !result.usedTerms) continue;
      const replacements = Object.fromEntries(
        Object.keys(result.usedTerms).map((used) => [used, base[0].code]),
      );
      expect(await saveTermsMock(code, { ...patch, replacements })).toEqual({
        ok: true,
      });
      expect(getVocabularyMock(code)?.terms).toHaveLength(1);
      // The entities have the other one now, so it is in use itself.
      expect(
        await saveTermsMock(code, {
          base: patch.terms,
          terms: [],
          replacements: {},
        }),
      ).toHaveProperty("usedTerms");
      return;
    }
    throw new Error("No entity has a term that can be replaced");
  });
});
