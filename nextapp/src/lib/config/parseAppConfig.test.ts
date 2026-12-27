import { describe, expect, it } from "vitest";

import { parseAppConfig } from "./parseAppConfig";

describe("parseAppConfig", () => {
  it("reads the variables without the space around them", () => {
    expect(
      parseAppConfig({ APP_TITLE: " Physics Lab ", APP_DESCRIPTION: "ELN" }),
    ).toEqual({ title: "Physics Lab", description: "ELN" });
  });

  it("has defaults for missing and blank variables", () => {
    const defaults = parseAppConfig({});
    expect(defaults.title).toBe("NextLaBIS");
    expect(parseAppConfig({ APP_TITLE: "", APP_DESCRIPTION: "  " })).toEqual(
      defaults,
    );
  });
});
