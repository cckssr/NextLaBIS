import { describe, expect, it } from "vitest";

import { parseAppConfig } from "./parseAppConfig";

describe("parseAppConfig", () => {
  it("reads the variables without the space around them", () => {
    expect(
      parseAppConfig({
        APP_TITLE: " Physics Lab ",
        APP_DESCRIPTION: "ELN",
        CONTACT_EMAIL: "help@example.org ",
        LOGIN_MESSAGE: "Use your university account",
        HELP_URL: "https://example.org/help",
      }),
    ).toEqual({
      title: "Physics Lab",
      description: "ELN",
      login: {
        contactEmail: "help@example.org",
        message: "Use your university account",
      },
      links: [{ label: "Help", href: "https://example.org/help" }],
    });
  });

  it("has defaults for missing and blank variables", () => {
    const defaults = parseAppConfig({});
    expect(defaults.title).toBe("NextLaBIS");
    expect(defaults.login).toEqual({});
    expect(
      parseAppConfig({
        APP_TITLE: "",
        APP_DESCRIPTION: "  ",
        CONTACT_EMAIL: "",
        LOGIN_MESSAGE: " ",
      }),
    ).toEqual(defaults);
  });
});
