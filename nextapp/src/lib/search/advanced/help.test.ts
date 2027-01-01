import { expect, it } from "vitest";

import { comparisonHint, PATTERN_TIPS } from "./help";
import { toPattern } from "./matchQueryMock";

it.each(PATTERN_TIPS)("$pattern finds $finds", ({ pattern, finds }) => {
  expect(toPattern(pattern).test(finds)).toBe(true);
  expect(toPattern(pattern).test("PRE_12")).toBe(false);
});

it("explains only what the name of a comparison leaves open", () => {
  const code = { id: "code", form: "text" } as const;
  expect(comparisonHint(code, { operator: "is", isNot: false })).toBe(
    "The whole code",
  );
  expect(comparisonHint(code, { operator: "is", isNot: true })).toBeUndefined();
  expect(
    comparisonHint(
      { id: "p.SIZE", form: "numbers" },
      { operator: "is", isNot: false },
    ),
  ).toBeUndefined();
});
