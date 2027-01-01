import { describe, expect, it } from "vitest";

import {
  objectInCollection,
  objectWithoutCollection,
} from "@/lib/mocks/entityShapes/entityShapeCases";
import { elnEntry2010Type } from "@/lib/mocks/objectTypes/elnEntry2010";
import type { PropertyAssignment } from "@/lib/properties/model";
import { isInProjectOverview } from "./isInProjectOverview";

const { assignments: assignments2010, values } = elnEntry2010Type;

/** The same type on openBIS 7, where internal codes have no `$`. */
const assignments7: PropertyAssignment[] = assignments2010
  .filter(({ propertyType }) => propertyType.managedInternally)
  .map((assignment) => ({
    ...assignment,
    propertyType: {
      ...assignment.propertyType,
      code: assignment.propertyType.code.replace("$", ""),
    },
  }));

describe("isInProjectOverview", () => {
  it("follows $SHOW_IN_PROJECT_OVERVIEW (openBIS 20.10)", () => {
    const listed = (code: string) =>
      isInProjectOverview(objectInCollection, assignments2010, values[code]);
    expect(listed("ENTRY1")).toBe(true);
    expect(listed("ENTRY2")).toBe(false);
  });

  it("follows SHOW_IN_PROJECT_OVERVIEW (openBIS 7)", () => {
    const listed = (value: string) =>
      isInProjectOverview(objectInCollection, assignments7, {
        SHOW_IN_PROJECT_OVERVIEW: value,
      });
    expect(listed("true")).toBe(true);
    expect(listed("false")).toBe(false);
  });

  it("leaves out objects of a collection without the flag", () => {
    expect(isInProjectOverview(objectInCollection, assignments7, {})).toBe(
      false,
    );
    expect(isInProjectOverview(objectInCollection, [], {})).toBe(false);
  });

  it("always lists objects without collection", () => {
    expect(isInProjectOverview(objectWithoutCollection, [], {})).toBe(true);
    expect(
      isInProjectOverview(objectWithoutCollection, assignments7, {
        SHOW_IN_PROJECT_OVERVIEW: "false",
      }),
    ).toBe(true);
  });

  it("does not take a relation that was not loaded for a missing one", () => {
    expect(isInProjectOverview({ collection: undefined }, [], {})).toBe(false);
  });
});
