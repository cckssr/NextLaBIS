import { describe, expect, it } from "vitest";

import { mockFile, mockUploadItems } from "@/lib/mocks/mockUploads";
import {
  addUploadItems,
  findUploadErrors,
  renameRefusedItems,
  toUploadItems,
} from "./uploadItems";

describe("toUploadItems", () => {
  it("reads the paths of dropped and chosen files", () => {
    const paths = ["./a.txt", "/folder/a.txt", "folder/b.txt"];
    expect(
      toUploadItems(paths.map((p) => mockFile(p))).map((i) => i.path),
    ).toEqual(["a.txt", "folder/a.txt", "folder/b.txt"]);
    expect(toUploadItems([new File([], "c.txt")])[0].path).toBe("c.txt");
  });

  it("joins accents that macOS writes apart", () => {
    const [item] = mockUploadItems("Gro\u0308ße.txt");
    expect(item.path).toBe("Größe.txt");
  });
});

it("leaves out files of the system, which folders contain", () => {
  const files = ["day/.DS_Store", "day/a.txt", "Thumbs.db"].map((path) =>
    mockFile(path),
  );
  expect(toUploadItems(files).map(({ path }) => path)).toEqual(["day/a.txt"]);
});

it("replaces a file with the same path", () => {
  const [a, b] = mockUploadItems("a", "b");
  const [newer] = mockUploadItems("a");
  expect(addUploadItems([a, b], [newer])).toEqual([newer, b]);
});

describe("findUploadErrors", () => {
  const errorsOf = (
    paths: string[],
    target: "DATASET" | "ENTITY",
    existing?: string[],
  ) =>
    Object.fromEntries(
      findUploadErrors(mockUploadItems(...paths), target, existing),
    );

  it("accepts names with accents, spaces, and signs", () => {
    const paths = ["Übersicht 1 (neu).csv", "日本/a+b=c.txt", ".hidden"];
    expect(errorsOf(paths, "ENTITY")).toEqual({});
    expect(errorsOf([...paths, "a&b: 5€ *?.txt"], "DATASET")).toEqual({});
  });

  it("names what openBIS refuses", () => {
    const { "a&b*c&.txt": signs, ...others } = errorsOf(
      ["a&b*c&.txt", "end.", " start", "x".repeat(216), "bad./a.txt"],
      "ENTITY",
    );
    expect(signs).toContain("accept & * in");
    expect(Object.keys(others)).toHaveLength(4);
    expect(errorsOf(["a\\b", "line\nbreak"], "DATASET")).toEqual({
      "a\\b": expect.stringContaining("\\"),
      "line\nbreak": expect.stringContaining("control character"),
    });
  });

  it("finds names that are taken, by files and by folders", () => {
    expect(
      errorsOf(["a", "b/c", "d", "e"], "ENTITY", ["a", "b", "d/x"]),
    ).toEqual({
      a: expect.stringContaining("a file with this name"),
      "b/c": expect.stringContaining("name of this folder"),
      d: expect.stringContaining("a folder with this name"),
    });
  });
});

describe("renameRefusedItems", () => {
  const rename = (paths: string[], existing?: string[]) => {
    const renamed = renameRefusedItems(
      mockUploadItems(...paths),
      "ENTITY",
      existing,
    );
    expect(findUploadErrors(renamed, "ENTITY", existing).size).toBe(0);
    return renamed;
  };

  it("replaces what openBIS refuses, also in folders", () => {
    const renamed = rename(["ok.txt", "r&d/a*.txt", " b. ", "&", ".afs.x"]);
    expect(renamed.map(({ path }) => path)).toEqual([
      "ok.txt",
      "r_d/a_.txt",
      "b",
      "_",
      "_afs.x",
    ]);
    expect(renamed[0].originalPath).toBeUndefined();
    expect(renamed[1].originalPath).toBe("r&d/a*.txt");
  });

  it("gives a number to names that are taken", () => {
    const paths = rename(
      ["a.txt", "b&.txt", "b*.txt", "b_.txt", "day"],
      ["a.txt", "a_2.txt", "day/x"],
    ).map(({ path }) => path);
    expect(paths).toEqual([
      "a_3.txt",
      "b__2.txt",
      "b__3.txt",
      "b_.txt",
      "day_2",
    ]);
  });

  it("shortens long names, but keeps the extension", () => {
    const long = `${"ä".repeat(200)}.csv`;
    const [first, second] = rename([long, `&${long}`]);
    expect(first.path).toMatch(/^ä+\.csv$/);
    expect(second.path).toMatch(/\.csv$/);
  });
});
