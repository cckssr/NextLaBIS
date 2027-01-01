import { afterEach, expect, it, vi } from "vitest";

import { createAfsFolder, moveAfsEntry, trashAfsEntry } from "./changeAfsFiles";

const session = { baseUrl: "https://openbis.test/", token: "token" };

/**
 * An AFS with these paths. It answers changes with `true` and does nothing,
 * like the real one in some cases, unless `onChange` does it.
 */
function serve(
  paths: string[],
  onChange: (params: URLSearchParams) => void = () => {},
) {
  const calls: string[] = [];
  vi.stubGlobal("fetch", async (href: URL | string, init?: RequestInit) => {
    const query = new URL(String(href)).searchParams;
    if (query.get("method") === "list") {
      const source = query.get("source") === "/" ? "" : query.get("source");
      return new Response(
        paths
          .filter((path) => path.slice(0, path.lastIndexOf("/")) === source)
          .map((path) => `1-1\t${path}\t-\tfalse\t1\t0`)
          .join("\n"),
      );
    }
    const params = new URLSearchParams(String(init?.body));
    calls.push(
      [params.get("method"), params.get("source"), params.get("target")]
        .filter(Boolean)
        .join(" "),
    );
    onChange(params);
    return new Response("true");
  });
  return calls;
}

/** Does what AFS is asked for. */
const obey = (paths: string[]) => (params: URLSearchParams) => {
  const source = params.get("source")!;
  const target =
    params.get("target") ??
    (params.get("method") === "delete" ? `/.afs.trash${source}` : source);
  if (params.get("method") !== "create") paths.splice(paths.indexOf(source), 1);
  paths.push(target);
};

afterEach(() => vi.unstubAllGlobals());

it("never asks AFS to move a folder into itself", async () => {
  const calls = serve(["/a"]);
  await expect(
    moveAfsEntry(session, "1-1", "/a", "/a/b"),
  ).rejects.toMatchObject({ category: "validation" });
  expect(calls).toEqual([]);
});

it("notices that AFS did not do what it confirmed", async () => {
  serve(["/a", "/file"]);
  const conflict = { category: "conflict" };
  await expect(
    moveAfsEntry(session, "1-1", "/a", "/file/a"),
  ).rejects.toMatchObject(conflict);
  await expect(
    createAfsFolder(session, "1-1", "/file/b"),
  ).rejects.toMatchObject(conflict);
});

it("moves to the trash and says where it is", async () => {
  const paths = ["/d/a"];
  const calls = serve(paths, obey(paths));
  expect(await trashAfsEntry(session, "1-1", "/d/a")).toBe("/.afs.trash/d/a");
  expect(calls).toEqual(["delete /d/a"]);
});

it("does not mix a folder with one that is in the trash", async () => {
  const paths = ["/d", "/.afs.trash/d"];
  const calls = serve(paths, obey(paths));
  const trashPath = await trashAfsEntry(session, "1-1", "/d");
  expect(trashPath).toMatch(/^\/\.afs\.trash\/d#[\d_]+$/);
  expect(calls).toHaveLength(2);
  expect(paths).toEqual(["/.afs.trash/d", trashPath]);
});
