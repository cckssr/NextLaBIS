import { describe, expect, it } from "vitest";

import { serverCapabilities } from "@/lib/mocks/entityShapes/entityShapeCases";
import { planMockData, SEED_PREFIX } from "./planMockData";

const internal = ["NAME", "DOCUMENT", "XMLCOMMENTS"];

describe.each([
  ["7", serverCapabilities.openbis7, internal],
  ["20.10", serverCapabilities.openbis2010, internal.map((code) => "$" + code)],
])("planMockData, %s", (_, capabilities, codes) => {
  const internalCodes = new Set(codes);
  const plan = planMockData({ capabilities, internalCodes });

  it("marks everything it creates", () => {
    const created = [
      plan.spaces,
      plan.vocabularies,
      plan.propertyTypes,
      plan.types,
    ].flatMap((list) => list.map(({ code }) => code));
    const identifiers = plan.entities.map(({ identifier }) =>
      identifier.replace("/", ""),
    );
    const unmarked = [...created, ...identifiers].filter(
      (code) => !code.startsWith(SEED_PREFIX),
    );
    expect(unmarked).toEqual([]);
  });

  it("gives every entity its mandatory properties, and no unknown ones", () => {
    for (const { kind, typeCode, identifier, properties } of plan.entities) {
      const type = plan.types.find(
        (t) => t.kind === kind && t.code === typeCode,
      );
      const assignments = type?.assignments ?? [];
      const sent = Object.keys(properties);
      const known = assignments.map((a) => a.propertyType.code);
      const mandatory = assignments
        .filter((a) => a.mandatory)
        .map((a) => a.propertyType.code);
      expect(known, identifier).toEqual(expect.arrayContaining(sent));
      expect(sent, identifier).toEqual(expect.arrayContaining(mandatory));
    }
  });

  it("creates what an entity needs before it", () => {
    const before = new Set<string>();
    for (const entity of plan.entities) {
      const needed = [
        entity.collection,
        entity.object,
        entity.container,
        ...entity.parents,
        ...entity.components,
      ];
      for (const id of needed)
        if (id) expect(before, entity.identifier).toContain(id);
      before.add(entity.identifier);
    }
  });

  it("uses the properties that openBIS defines itself", () => {
    const entry = plan.types.find(({ code }) => code === "NLB_ENTRY");
    const used = entry?.assignments.map((a) => a.propertyType.code);
    expect(used).toEqual(expect.arrayContaining(codes));
    // Next to it, the lab has a property `NAME` of its own.
    expect(used).toContain("NLB_NAME");
  });
});
