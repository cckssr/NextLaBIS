import { expect, it } from "vitest";

import {
  closestFolder,
  findFolders,
  firstFolderWithChoice,
  isWithin,
  parentFolder,
} from "./fileTree";

const files = (...paths: string[]) => paths.map((path) => ({ path }));

it("finds every folder, also empty ones, as a person would sort them", () => {
  expect(
    findFolders(files("/a.txt", "/run_10/x/b.txt", "/run_2/c.txt"), [
      "/empty",
      "/run_2",
    ]),
  ).toEqual(["/empty", "/run_2", "/run_10", "/run_10/x"]);
});

it("does not take a similar name for a folder", () => {
  expect(isWithin("/ab/c", "/a")).toBe(false);
  expect(isWithin("/a", "/a")).toBe(false);
  expect(isWithin("/a/b/c", "/a")).toBe(true);
  expect(isWithin("/a", "")).toBe(true);
  expect(parentFolder("/a")).toBe("");
});

it("goes up from a folder that is gone", () => {
  expect(closestFolder("/a/b/c", ["/a", "/a/b"])).toBe("/a/b");
  expect(closestFolder("/a/b", [])).toBe("");
});

it("skips folders that only contain another one", () => {
  expect(
    firstFolderWithChoice(
      files("/original/DEFAULT/a", "/original/DEFAULT/b/c"),
    ),
  ).toBe("/original/DEFAULT");
  expect(firstFolderWithChoice(files("/original/a/x", "/original/b/y"))).toBe(
    "/original",
  );
  expect(firstFolderWithChoice(files("/a"))).toBe("");
  expect(firstFolderWithChoice([])).toBe("");
});
