import { describe, expect, it, vi } from "vitest";

import type { FileChange } from "./fileChanges";
import {
  findMoveTargets,
  planMoves,
  runFileChanges,
  withoutNested,
} from "./severalFiles";

it("leaves out what moves with its folder", () => {
  expect(withoutNested(["/a", "/a/b.txt", "/a/c/d.txt", "/ab.txt"])).toEqual([
    "/a",
    "/ab.txt",
  ]);
});

describe("findMoveTargets", () => {
  const folders = ["/a", "/a/b", "/c"];

  it("offers no folder that is moved itself, or is in one", () => {
    expect(findMoveTargets(["/a", "/x.txt"], folders)).toEqual(["/c"]);
  });

  it("offers a folder if only some of the files are there", () => {
    expect(findMoveTargets(["/c/x.txt", "/y.txt"], folders)).toEqual([
      "",
      "/a",
      "/a/b",
      "/c",
    ]);
    expect(findMoveTargets(["/x.txt"], folders)).not.toContain("");
  });
});

describe("planMoves", () => {
  it("skips what is there already", () => {
    expect(planMoves(["/c/x.txt", "/y.txt"], "/c", ["/c/x.txt"])).toEqual({
      ok: true,
      moves: [{ type: "move", path: "/y.txt", to: "/c/y.txt" }],
    });
  });

  it("finds a name that is taken, also among the files that move", () => {
    expect(planMoves(["/x.txt"], "/c", ["/c/x.txt"]).ok).toBe(false);
    expect(planMoves(["/a/x.txt", "/b/x.txt"], "", []).ok).toBe(false);
  });
});

it("stops at the first change that is refused", async () => {
  const changes = ["/a", "/b", "/c"].map((path): FileChange => ({
    type: "trash",
    path,
  }));
  const apply = vi.fn(async ({ path }: FileChange) =>
    path === "/b"
      ? { ok: false as const, error: "no" }
      : { ok: true as const, trashPath: `/.afs.trash${path}` },
  );
  const onProgress = vi.fn();
  expect(await runFileChanges(changes, apply, onProgress)).toEqual({
    done: [{ change: changes[0], trashPath: "/.afs.trash/a" }],
    error: "no",
  });
  expect(apply).toHaveBeenCalledTimes(2);
  expect(onProgress).toHaveBeenLastCalledWith(1);
});
