import { expect, it } from "vitest";

import { getServerCapabilities } from "@/lib/openbis/getServerCapabilities";
import { OpenbisError } from "@/lib/openbis/OpenbisError";
import { callOpenbis, callPublic, dto } from "@/lib/openbis/rpc";
import { login, logout } from "@/lib/openbis/session";
import { categoryOf, connect, password, server, userId } from "./connection";

it("knows the version of the server", async () => {
  const session = await connect();
  const { majorVersion } = await getServerCapabilities(server);
  const information = await callOpenbis<Record<string, string>>(
    session,
    "getServerInformation",
  );
  await callOpenbis(session, "logout");
  console.log(`openBIS ${information["openbis-version"] ?? "?"}`);
  expect([3, 7]).toContain(majorVersion);
  expect(Number(information["api-version"].split(".")[0])).toBe(majorVersion);
});

it("signs in to a supported server", async () => {
  const token = await login(server, userId, password);
  expect(token).toBeTruthy();
  await logout({ ...server, token: token! });
});

it("returns null for a wrong password", async () => {
  expect(await login(server, userId, "wrong password")).toBeNull();
});

it("recognizes a session that has ended", async () => {
  const session = await connect();
  await callOpenbis(session, "logout");
  const call = callOpenbis(session, "searchSpaces", [
    dto("space.search.SpaceSearchCriteria"),
    dto("space.fetchoptions.SpaceFetchOptions"),
  ]);
  const error = await call.catch((e: unknown) => e);
  expect(error).toBeInstanceOf(OpenbisError);
  const { category, message } = error as OpenbisError;
  expect(category).toBe("session");
  expect(message).not.toContain(session.token);
});

it("recognizes an unknown entity", async () => {
  const session = await connect();
  // Changes nothing, because there is no such object.
  const update = dto("sample.update.SampleUpdate", {
    sampleId: dto("sample.id.SamplePermId", { permId: "NO-SUCH-OBJECT" }),
  });
  const category = await categoryOf(
    callOpenbis(session, "updateSamples", [[update]]),
  );
  await callOpenbis(session, "logout");
  expect(category).toBe("notFound");
});

it("reports a server that does not answer", async () => {
  const nobody = { baseUrl: "http://127.0.0.1:1" };
  expect(await categoryOf(callPublic(nobody, "getMajorVersion"))).toBe(
    "server",
  );
});
