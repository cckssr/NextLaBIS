import { afterEach, describe, expect, it, vi } from "vitest";

import { objectInCollection } from "@/lib/mocks/entityShapes/entityShapeCases";
import { parseFileChange, type FileChange } from "./fileChanges";
import { changeFilesMock, getEntityFilesMock } from "./mockProvider";
import { requestFileChange } from "./requestFileChange";

describe("parseFileChange", () => {
  it.each<FileChange>([
    { type: "createFolder", path: "/a/b" },
    { type: "trash", path: "/a" },
    { type: "move", path: "/a", to: "/ab" },
    { type: "restore", path: "/.afs.trash/a", to: "/a" },
  ])("accepts $type", (change) => {
    expect(parseFileChange(change)).toEqual(change);
  });

  it.each([
    // openBIS 7.1 locks all files of the entity for good after these two.
    { type: "move", path: "/a", to: "/a/b" },
    { type: "move", path: "/a", to: "/a/b/c" },
    { type: "move", path: "/a", to: "/a" },
    { type: "move", path: "/a", to: "/../b" },
    { type: "move", path: "/a" },
    { type: "trash", path: "/.afs.trash" },
    { type: "trash", path: "/" },
    { type: "createFolder", path: "a" },
    { type: "restore", path: "/b", to: "/a" },
    { type: "restore", path: "/.afs.trash/a", to: "/.afs.snapshots/a" },
    { type: "delete", path: "/a" },
    null,
  ])("refuses %j", (change) => {
    expect(parseFileChange(change)).toBeNull();
  });
});

describe("requestFileChange", () => {
  const owner = { kind: "OBJECT", permId: "1-1" } as const;
  const change = { type: "trash", path: "/a" } as const;
  afterEach(() => vi.unstubAllGlobals());

  it("returns where the file is now", async () => {
    const mock = vi.fn<typeof fetch>(async () =>
      Response.json({ ok: true, trashPath: "/.afs.trash/a" }),
    );
    vi.stubGlobal("fetch", mock);
    expect(await requestFileChange(owner, change)).toEqual({
      ok: true,
      trashPath: "/.afs.trash/a",
    });
    expect(JSON.parse(String(mock.mock.calls[0][1]?.body))).toEqual({
      owner: "/object/1-1",
      change,
    });
  });

  it.each([
    [409, /with this name already/],
    [403, /frozen/],
    [502, /No answer from openBIS/],
  ])("explains status %i", async (status, text) => {
    vi.stubGlobal("fetch", async () => new Response(null, { status }));
    expect(await requestFileChange(owner, change)).toEqual({
      ok: false,
      error: expect.stringMatching(text),
    });
  });
});

it("moves mock files with their folder, and brings them back", () => {
  const { permId } = objectInCollection;
  const owner = { kind: "OBJECT", permId } as const;
  const paths = () => getEntityFilesMock(owner).files!.map(({ path }) => path);
  const before = paths();
  changeFilesMock(owner, { type: "move", path: "/spectra", to: "/new/pl" });
  expect(paths()).toEqual(
    before.map((path) => path.replace("/spectra", "/new/pl")),
  );
  expect(getEntityFilesMock(owner).folders).toContain("/new");
  const { trashPath } = changeFilesMock(owner, {
    type: "trash",
    path: "/new/pl",
  }) as { trashPath: string };
  expect(paths()).toEqual([]);
  changeFilesMock(owner, {
    type: "restore",
    path: trashPath,
    to: "/spectra",
  });
  expect(paths()).toEqual(before);
  expect(() =>
    changeFilesMock(owner, { type: "createFolder", path: "/spectra" }),
  ).toThrow(expect.objectContaining({ category: "conflict" }));
});
