import { expect, it } from "vitest";

import { parseOperatorLinks } from "./parseOperatorLinks";

it("reads the links that are set, always in the same order", () => {
  expect(
    parseOperatorLinks({
      HELP_URL: "mailto:help@example.org",
      IMPRINT_URL: " https://example.org/imprint ",
      PRIVACY_URL: "",
    }),
  ).toEqual({
    links: [
      { label: "Imprint", href: "https://example.org/imprint" },
      { label: "Help", href: "mailto:help@example.org" },
    ],
    invalid: [],
  });
});

it("leaves out and names what is no address", () => {
  expect(
    parseOperatorLinks({
      IMPRINT_URL: "example.org/imprint",
      PRIVACY_URL: "javascript:alert(1)",
      HELP_URL: "/help",
    }),
  ).toEqual({ links: [], invalid: ["IMPRINT_URL", "PRIVACY_URL", "HELP_URL"] });
});
