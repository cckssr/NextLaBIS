import { expect, it } from "vitest";

import { checkServerUrl } from "./checkServerUrl";

it.each([
  "https://openbis.example.org",
  "https://openbis.example.org/",
  "http://localhost:8080",
])("accepts %s", (address) => {
  expect(checkServerUrl(address)).toBeNull();
});

it.each(["openbis.example.org", "localhost:8080", "ftp://openbis.example.org"])(
  "asks for the protocol of %s",
  (address) => {
    expect(checkServerUrl(address)).toMatch("must start with https://");
  },
);

it("names the address without the path, and never a password", () => {
  const address = "https://user:secret@openbis.example.org/openbis/webapp/";
  expect(checkServerUrl(address)).toBe(
    "OPENBIS_URL must not have a path. Set it to https://openbis.example.org",
  );
});
