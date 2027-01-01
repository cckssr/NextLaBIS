import { describe, expect, it } from "vitest";

import type { PropertyAssignment } from "@/lib/properties/model";
import {
  changeField,
  dissolveSection,
  findFieldChanges,
  getPatternError,
  getSectionError,
  moveField,
  newSectionTitle,
  stepField,
  stepSection,
  toEditedAssignments,
  toEditedSections,
  UNTITLED,
  type EditedSection,
} from "./fieldEditor";

const assign = (
  code: string,
  section?: string,
  more: Partial<PropertyAssignment> = {},
): PropertyAssignment => ({
  propertyType: { code, label: code, dataType: "VARCHAR" },
  section,
  ordinal: 0,
  mandatory: false,
  showInEditView: true,
  ...more,
});

const stored = [
  assign("A"),
  assign("B"),
  assign("C", "One"),
  assign("D", "One", { managedInternally: true }),
  assign("E", "Two"),
].map((a, index) => ({ ...a, ordinal: index + 1 }));
const start = toEditedSections(stored);

/** `A B | One: C D` */
const show = (sections: EditedSection[]) =>
  sections
    .map(
      ({ title, fields }) =>
        (title && `${title}: `) +
        fields.map((f) => f.assignment.propertyType.code).join(" "),
    )
    .join(" | ");
const kinds = (sections: EditedSection[]) =>
  findFieldChanges(stored, sections).map(({ code, kind }) => `${code} ${kind}`);

it("reads a type and gives it back", () => {
  expect(show(start)).toBe("A B | One: C D | Two: E");
  expect(toEditedAssignments(start)).toEqual(stored);
  expect(kinds(start)).toEqual([]);
  // There is always a place without a section.
  expect(show(toEditedSections([assign("X", "One")]))).toBe(" | One: X");
});

describe("moving", () => {
  it("steps within a section and into the next", () => {
    expect(show(stepField(start, "A", 1))).toBe("B A | One: C D | Two: E");
    expect(show(stepField(start, "B", 1))).toBe("A | One: B C D | Two: E");
    expect(show(stepField(start, "E", -1))).toBe("A B | One: C D E | Two: ");
    expect(stepField(start, "A", -1)).toBe(start);
    expect(stepField(start, "E", 1)).toBe(start);
  });

  it("keeps an internal property in its section", () => {
    expect(stepField(start, "D", 1)).toBe(start);
    expect(moveField(start, "D", UNTITLED, 0)).toBe(start);
    expect(show(stepField(start, "D", -1))).toBe("A B | One: D C | Two: E");
  });

  it("moves sections, but none above the one without a name", () => {
    const [, one, two] = start;
    expect(show(stepSection(start, two.id, -1))).toBe(
      "A B | Two: E | One: C D",
    );
    expect(stepSection(start, one.id, -1)).toBe(start);
    expect(stepSection(start, two.id, 1)).toBe(start);
    expect(stepSection(start, UNTITLED, 1)).toBe(start);
  });

  it("removes only the heading of a section", () => {
    expect(show(dissolveSection(start, start[2].id))).toBe("A B | One: C D E");
  });
});

describe("changes", () => {
  it("names only what was moved, not what made room", () => {
    expect(kinds(moveField(start, "B", UNTITLED, 0))).toHaveLength(1);
    expect(kinds(stepSection(start, start[2].id, -1))).toEqual(["E moved"]);
  });

  it("tells what was removed, added, and changed", () => {
    const removed = changeField(start, "A", (f) => ({ ...f, isRemoved: true }));
    expect(kinds(removed)).toEqual(["A removed"]);
    expect(
      toEditedAssignments(removed).map((a) => a.propertyType.code),
    ).toEqual(["B", "C", "D", "E"]);

    const added = toEditedSections([
      ...stored,
      assign("F", "Two", { ordinal: 9 }),
    ]);
    expect(kinds(added)).toEqual(["F added"]);

    const renamed = start.map((s) =>
      s.title === "Two" ? { ...s, title: " Three " } : s,
    );
    expect(kinds(renamed)).toEqual(["E changed"]);
  });

  it("is nothing if a pattern has no type", () => {
    const same = changeField(start, "A", (f) => ({
      ...f,
      assignment: { ...f.assignment, patternType: "NONE", pattern: "x" },
    }));
    expect(kinds(same)).toEqual([]);
  });
});

it("finds names and patterns that cannot be saved", () => {
  const twice = start.map((s) => (s.title ? { ...s, title: "Same" } : s));
  expect(twice.map((s) => getSectionError(twice, s))).toEqual([
    null,
    "Another section has this name",
    "Another section has this name",
  ]);
  const empty = { ...start[1], title: " " };
  expect(getSectionError([empty], empty)).toBe("Enter a name");
  expect(newSectionTitle([{ ...empty, title: "New section" }])).toBe(
    "New section 2",
  );
  expect(getPatternError({ patternType: "RANGES" })).toBe("Enter a value");
  expect(getPatternError({ pattern: "1-2", patternType: "RANGES" })).toBeNull();
  expect(getPatternError({ pattern: "low", patternType: "VALUES" })).toMatch(
    /quotation marks/,
  );
  expect(
    getPatternError({ pattern: '"low"', patternType: "VALUES" }),
  ).toBeNull();
  expect(getPatternError({})).toBeNull();
});
