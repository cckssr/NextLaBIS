import { describe, expect, it } from "vitest";

import { objectDetailAssignments } from "@/lib/mocks/mockObjectDetail";
import {
  groupBySection,
  propertySectionId,
  propertySectionLinks,
} from "./formSections";
import type { PropertyAssignment } from "../model";

function assignment(
  code: string,
  ordinal: number,
  section?: string,
): PropertyAssignment {
  return {
    propertyType: { code, label: code, dataType: "VARCHAR" },
    mandatory: false,
    section,
    ordinal,
    showInEditView: true,
  };
}

function summary(assignments: PropertyAssignment[]) {
  return groupBySection(assignments).map((section) => [
    section.title,
    ...section.assignments.map((a) => a.propertyType.code),
  ]);
}

describe("groupBySection", () => {
  it("orders by ordinal, not by position", () => {
    expect(
      summary([
        assignment("C", 3, "Two"),
        assignment("B", 2, "One"),
        assignment("A", 1, "One"),
      ]),
    ).toEqual([
      ["One", "A", "B"],
      ["Two", "C"],
    ]);
  });

  it("merges an interrupted section", () => {
    expect(
      summary([
        assignment("A", 1, "One"),
        assignment("B", 2, "Two"),
        assignment("C", 3, "One"),
      ]),
    ).toEqual([
      ["One", "A", "C"],
      ["Two", "B"],
    ]);
  });

  it("puts properties without a section first", () => {
    expect(
      summary([
        assignment("A", 1, "One"),
        assignment("B", 2),
        assignment("C", 3, " "),
      ]),
    ).toEqual([
      [null, "B", "C"],
      ["One", "A"],
    ]);
  });

  it("keeps every assignment of the mock type", () => {
    const sections = groupBySection(objectDetailAssignments);
    expect(sections.flatMap((s) => s.assignments)).toHaveLength(
      objectDetailAssignments.length,
    );
  });
});

describe("propertySectionId", () => {
  it("contains no spaces", () => {
    expect(propertySectionId("properties", "Optical  properties")).toBe(
      "properties-Optical-properties",
    );
  });
});

describe("propertySectionLinks", () => {
  it("has a link per heading, none for properties without a section", () => {
    expect(
      propertySectionLinks(
        "properties",
        [
          assignment("A", 1, "Optical properties"),
          assignment("B", 2),
          assignment("C", 3, "Storage"),
          assignment("D", 4, "Storage"),
        ],
        { A: "", B: "x", D: "x" },
      ),
    ).toEqual([
      {
        id: "properties-Optical-properties",
        title: "Optical properties",
        hidden: true,
      },
      { id: "properties-Storage", title: "Storage", hidden: false },
    ]);
  });
});
