import { expect, it } from "vitest";

import { readChosenFiles } from "./readChosenFiles";
import { toUploadItems } from "./uploadItems";

const fileEntry = (fullPath: string) => ({
  isFile: true,
  fullPath,
  file: (done: (file: File) => void) =>
    done(new File(["x"], fullPath.slice(fullPath.lastIndexOf("/") + 1))),
});

/** Gives two entries at a time, as browsers do with 100. */
const folderEntry = (fullPath: string, entries: unknown[]) => ({
  isDirectory: true,
  fullPath,
  createReader: () => {
    const left = [...entries];
    return {
      readEntries: (done: (part: unknown[]) => void) => done(left.splice(0, 2)),
    };
  },
});

const item = (entry: unknown, file: File | null = null) => ({
  kind: "file",
  webkitGetAsEntry: () => entry,
  getAsFile: () => file,
});

const pathsOf = async (items: unknown[]) => {
  const files = await readChosenFiles({
    type: "drop",
    dataTransfer: { items },
  });
  return toUploadItems(files as File[]).map(({ path }) => path);
};

it("reads all files of a dropped folder, whatever their names", async () => {
  const folder = folderEntry("/day", [
    fileEntry("/day/10:30.csv"),
    fileEntry("/day/what?.txt"),
    folderEntry("/day/raw", [fileEntry("/day/raw/a.csv")]),
    folderEntry("/day/empty", []),
  ]);
  const single = item(fileEntry("/b.csv"), new File(["x"], "b.csv"));
  expect(await pathsOf([item(folder), single])).toEqual([
    "day/10:30.csv",
    "day/what?.txt",
    "day/raw/a.csv",
    "b.csv",
  ]);
});

it("finds nothing in an empty folder", async () => {
  expect(await pathsOf([item(folderEntry("/empty", []))])).toEqual([]);
});

it("takes the files that were chosen", async () => {
  const file = new File(["x"], "a.csv");
  expect(
    await readChosenFiles({ type: "change", target: { files: [file] } }),
  ).toEqual([file]);
});
