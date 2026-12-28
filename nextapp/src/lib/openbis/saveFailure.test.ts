import { describe, expect, it } from "vitest";

import { classifyError } from "./classifyError";
import { toSaveFailure } from "./saveFailure";

const failure = (message: string, changed = {}) =>
  toSaveFailure(classifyError({ message }), changed);

describe("toSaveFailure", () => {
  it("shows an error at the property openBIS names", () => {
    expect(
      failure("Value of mandatory property 'NAME' not specified.", {
        $NAME: null,
      }),
    ).toEqual({
      ok: false,
      propertyErrors: {
        $NAME: "Required",
      },
    });
    expect(
      failure("Value of mandatory property 'XRD.ANGLE' not specified.", {
        ANGLE: null,
      }),
    ).toEqual({ ok: false, propertyErrors: { ANGLE: "Required" } });
  });

  it("finds the property by its value if openBIS names none", () => {
    const pattern =
      "Insert/Update failed - Value: 'abc' is not matching defined pattern!\n";
    expect(failure(pattern, { A: "abc", B: "x" })).toMatchObject({
      propertyErrors: { A: expect.stringMatching(/^The value does not have/) },
    });
    // It could be either.
    expect(failure(pattern, { A: "abc", B: "ABC" })).toMatchObject({
      formError: expect.any(String),
    });
    expect(
      failure(
        "Insert/Update of object failed because property contains value that is not unique! (value:  u-1)",
        { A: ["u-1", "u-2"], B: 1 },
      ),
    ).toMatchObject({ propertyErrors: { A: expect.any(String) } });
  });

  it("shows only what the user can understand", () => {
    expect(
      failure("Validation of sample /A/B (T) failed. The oven is too hot."),
    ).toEqual({ ok: false, formError: "The oven is too hot." });
    expect(
      failure(
        "ERROR: Operation INSERT is not allowed because sample A or B is frozen.\n  Where: PL/pgSQL function x()",
      ),
    ).toEqual({
      ok: false,
      formError: "Not possible, because A or B is frozen in openBIS.",
    });
    expect(
      failure("Access denied to object with SamplePermId = [1].", {}),
    ).toEqual({
      ok: false,
      formError: "You do not have the right to make this change.",
    });
  });

  it("passes on what the user can do nothing about", () => {
    expect(() => failure("Something new")).toThrow("Something new");
    const bug = new TypeError("bug");
    expect(() => toSaveFailure(bug, {})).toThrow(bug);
  });
});
