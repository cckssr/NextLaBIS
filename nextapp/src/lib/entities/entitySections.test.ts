import { describe, expect, it } from "vitest";

import { ENTITY_SECTION_TITLES, ENTITY_SECTIONS } from "./entitySections";

const order = Object.keys(ENTITY_SECTION_TITLES);

describe("ENTITY_SECTIONS", () => {
  it.each(Object.entries(ENTITY_SECTIONS))(
    "lists the sections of a %s in the common order, once each",
    (_kind, sections) => {
      const positions = sections.map((id) => order.indexOf(id));
      expect(positions).toEqual([...new Set(positions)].sort((a, b) => a - b));
    },
  );

  it("shows properties only for kinds that have them in openBIS", () => {
    const withProperties = Object.entries(ENTITY_SECTIONS)
      .filter(([, sections]) => sections.some((id) => id === "properties"))
      .map(([kind]) => kind);
    expect(withProperties).toEqual(["COLLECTION", "OBJECT", "DATASET"]);
  });

  it("shows a description only for kinds that have the field in openBIS", () => {
    const withDescription = Object.entries(ENTITY_SECTIONS)
      .filter(([, sections]) => sections.some((id) => id === "description"))
      .map(([kind]) => kind);
    expect(withDescription).toEqual(["SPACE", "PROJECT"]);
  });
});
