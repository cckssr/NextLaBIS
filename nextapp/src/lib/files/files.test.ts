import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { fileHref, parseFileParams } from "./fileParams";
import { getEntityFiles } from "./getEntityFiles";
import { getFileContentMock } from "./mockProvider";
import { toAttachment } from "./toAttachment";
import type { FileId } from "./model";
import type { OpenbisPermId } from "@/lib/model/OpenBISModel";

const session = { baseUrl: "https://openbis.test", token: "token" };
vi.mock("@/lib/auth/getSession", () => ({
  runAsUser: (call: (s: typeof session) => unknown) => call(session),
}));

const permId = "1-1" as OpenbisPermId;
const object = { kind: "OBJECT", permId } as const;

beforeEach(() => {
  vi.stubEnv("OPENBIS_URL", session.baseUrl);
  vi.spyOn(console, "error").mockReturnValue();
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it("writes a link that the route can read", () => {
  const file: FileId = {
    ownerKind: "OBJECT",
    ownerPermId: "20240115093015001-5001",
    path: "/Übersicht #1/a+b & 100%.csv",
  };
  const { searchParams } = new URL(fileHref(file), "https://nextlabis.test");
  expect(parseFileParams(searchParams)).toEqual(file);
});

it.each([
  "",
  "owner=/object/1",
  "path=/a",
  "owner=/space/A&path=/a",
  "owner=/object/1&path=a",
])("refuses an incomplete link: %s", (query) => {
  expect(parseFileParams(new URLSearchParams(query))).toBeNull();
});

it("saves a file under its name, with any character", () => {
  expect(toAttachment("/raw/Übersicht (1)'s;\r\n.csv")).toBe(
    "attachment; filename*=UTF-8''%C3%9Cbersicht%20%281%29%27s%3B%0D%0A.csv",
  );
});

/** Answers the version first, then the file server. */
function answer(majorVersion: number, files: Response) {
  const mock = vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(Response.json({ result: majorVersion }))
    .mockResolvedValueOnce(files);
  vi.stubGlobal("fetch", mock);
  return mock;
}

it("asks only openBIS 7 for files of an object", async () => {
  answer(7, new Response("1-1\t/a.txt\ta.txt\tfalse\t1\t0"));
  expect((await getEntityFiles(object)).files).toHaveLength(1);
  const mock = answer(3, new Response());
  expect(await getEntityFiles(object)).toEqual({ files: null });
  expect(mock).toHaveBeenCalledTimes(1);
});

it("sorts files as a person would", async () => {
  const names = ["frame_10", "b/x", "frame_2", "Alpha"];
  const lines = names.map((name) => `1-1\t/${name}\t${name}\tfalse\t1\t0`);
  answer(7, new Response(lines.join("\n")));
  const { files } = await getEntityFiles(object);
  expect(files?.map(({ name }) => name)).toEqual([
    "Alpha",
    "b/x",
    "frame_2",
    "frame_10",
  ]);
});

it("asks for no files of a container", async () => {
  expect(
    await getEntityFiles({ kind: "DATASET", permId, datasetKind: "CONTAINER" }),
  ).toEqual({ files: null });
});

it("shows the page without files if they could not be loaded", async () => {
  answer(7, new Response("", { status: 502 }));
  expect(await getEntityFiles(object)).toEqual({
    files: [],
    filesError: expect.stringContaining("Reload the page"),
  });
});

it("has mock data without a server", async () => {
  vi.stubEnv("OPENBIS_URL", "");
  expect(await getEntityFiles(object)).toEqual({ files: [], folders: [] });
  const content = getFileContentMock("/a.csv");
  expect(await new Response(content).text()).toContain("/a.csv");
});
