import { describe, expect, it } from "vitest";

import errors2010 from "../../../recordings/openbis-20.10/errors.json";
import errors7 from "../../../recordings/openbis-7/errors.json";
import { classifyError } from "./classifyError";

const classify = (message: string | null, exceptionTypeName = "") =>
  classifyError({ message, data: { exceptionTypeName } });

describe.each([
  ["openBIS 7", errors7],
  ["openBIS 20.10", errors2010],
])("classifyError with recorded errors of %s", (_, errors) => {
  it.each(errors)("$category: $message", (recorded) => {
    const error = classify(recorded.message, recorded.exceptionTypeName);
    expect(error.category).toBe(recorded.category);
    expect(error.propertyCode).toBe(
      "propertyCode" in recorded ? recorded.propertyCode : undefined,
    );
  });
});

describe("classifyError", () => {
  it("takes an unknown text for a server error", () => {
    expect(classify("Something new").category).toBe("server");
    expect(classify(null).category).toBe("server");
  });

  it("knows the errors of a script and of a circle", () => {
    expect(
      classify("Validation of sample /A/B (T) failed. Too hot").category,
    ).toBe("validation");
    expect(classify("Circular dependency found: /A/B").category).toBe(
      "conflict",
    );
  });

  it("knows why nothing was created", () => {
    for (const message of [
      "Insert/Update of sample (code: X) failed because sample with the same code already exists.",
      "Project already exists in the database and needs to be unique.",
      "Experiment already exists in the database and needs to be unique.",
    ])
      expect(classify(message).category).toBe("conflict");
    expect(
      classify("The code 'A B' contains illegal characters.").category,
    ).toBe("validation");
  });

  it("is not misled by the value the user entered", () => {
    const error = classify(
      "Integer value 'Access denied to object with ' has improper format.",
    );
    expect(error.category).toBe("validation");
  });

  it("removes internal details and the session token", () => {
    expect(
      classify("Unknown sample: /A/B (Context: [updating {\n x }])").message,
    ).toBe("Unknown sample: /A/B");
    expect(
      classify(
        "Session token 'jane-261223234225379x0123456789ABCDEF0123456789ABCDEF' is invalid",
      ).message,
    ).toBe("Session token '…' is invalid");
  });
});
