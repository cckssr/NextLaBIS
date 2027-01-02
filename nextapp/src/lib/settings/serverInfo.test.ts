import { expect, it } from "vitest";

import { toOpenbisInfo } from "./serverInfo";

it("leaves out everything that is not meant for the browser", () => {
  const info = toOpenbisInfo({
    "openbis-version": "7.1.0",
    "as-service-properties": "database.owner-password=secret",
    "some.new.password": "secret",
  });
  expect(info.version).toBe("7.1.0");
  expect(JSON.stringify(info)).not.toContain("secret");
});

it("tells unknown from turned off", () => {
  const info = toOpenbisInfo({
    "archiving-configured": "false",
    "create-continuous-sample-codes": null,
  });
  expect(info).toMatchObject({
    hasArchive: false,
    hasContinuousCodes: null,
    accessTokenDays: null,
    plugins: [],
  });
});
