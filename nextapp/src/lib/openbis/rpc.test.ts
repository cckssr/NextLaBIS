import { afterEach, expect, it, vi } from "vitest";

import { getServerCapabilities } from "./getServerCapabilities";
import { callOpenbis, callPublic, dto } from "./rpc";

const server = { baseUrl: "https://openbis.test/" };

/** Answers every call, and collects the requests. */
function answer(body: unknown, init?: ResponseInit) {
  const mock = vi.fn<typeof fetch>(async () => Response.json(body, init));
  vi.stubGlobal("fetch", mock);
  return mock;
}

afterEach(() => vi.unstubAllGlobals());

it("sends the session first and gives every DTO its own @id", async () => {
  const mock = answer({ result: {} });
  await callOpenbis({ ...server, token: "secret" }, "getSamples", [
    [dto("sample.id.SamplePermId", { permId: "1" })],
    dto("sample.fetchoptions.SampleFetchOptions", {
      type: dto("sample.fetchoptions.SampleTypeFetchOptions"),
    }),
  ]);
  const [url, init] = mock.mock.calls[0];
  expect(url).toBe(
    "https://openbis.test/openbis/openbis/rmi-application-server-v3.json",
  );
  expect(JSON.parse(String(init?.body))).toMatchObject({
    method: "getSamples",
    params: [
      "secret",
      [{ "@id": 1, "@type": "as.dto.sample.id.SamplePermId", permId: "1" }],
      { "@id": 2, type: { "@id": 3 } },
    ],
  });
});

it("reports a failed connection as server error", async () => {
  answer("starting", { status: 503 });
  await expect(callPublic(server, "getMajorVersion")).rejects.toMatchObject({
    name: "OpenbisError",
    category: "server",
  });
  vi.stubGlobal("fetch", async () => {
    throw new TypeError("fetch failed");
  });
  await expect(callPublic(server, "getMajorVersion")).rejects.toMatchObject({
    category: "server",
  });
});

it("reports an error of the API with its category", async () => {
  // openBIS sends errors with status 200.
  answer({ error: { code: 0, message: "Unknown sample: /A/B" } });
  await expect(callPublic(server, "getSamples")).rejects.toMatchObject({
    category: "notFound",
  });
});

it("knows the capabilities of both supported versions", async () => {
  answer({ result: 7 });
  expect(await getServerCapabilities(server)).toMatchObject({
    majorVersion: 7,
    afs: true,
    material: false,
  });
  answer({ result: 3 });
  expect(await getServerCapabilities(server)).toMatchObject({
    majorVersion: 3,
    afs: false,
    material: true,
  });
});

it("refuses other versions with a clear message", async () => {
  answer({ result: 6 });
  await expect(getServerCapabilities(server)).rejects.toThrow(
    "supports openBIS 20.10 and 7",
  );
});
