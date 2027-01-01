import { describe, expect, it } from "vitest";

import { mockFile, mockUploadItems } from "@/lib/mocks/mockUploads";
import { addUploadItems, findUploadErrors, toUploadItems } from "./uploadItems";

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
