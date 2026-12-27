import { expect, it } from "vitest";

import { loginHref, toReturnPath } from "./returnPath";

it("keeps pages of the app", () => {
  expect(toReturnPath("/object/1?tab=a")).toBe("/object/1?tab=a");
  expect(toReturnPath("/space/MY.SPACE")).toBe("/space/MY.SPACE");
});

it.each([
  undefined,
  ["/object/1"],
  "",
  "https://evil.test/",
  "//evil.test/a",
  "/\\evil.test",
  "/\t/evil.test",
  "/.//evil.test",
  "/a/..//evil.test",
  "javascript:alert(1)",
  // Would lead back to the form.
  "/login?from=/login",
])("leads to the start page instead of %j", (value) => {
  expect(toReturnPath(value)).toBe("/");
});

it("writes the page into the address of the login", () => {
  expect(loginHref("/create/object?type=A&in=1")).toBe(
    "/login?from=%2Fcreate%2Fobject%3Ftype%3DA%26in%3D1",
  );
  expect(loginHref("/")).toBe("/login");
  expect(loginHref(null)).toBe("/login");
});
