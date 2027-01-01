import { describe, expect, it } from "vitest";

import {
  datasetPartHref,
  entityPartHref,
  isUploadId,
  isUploadPath,
  parseFilePart,
  parseUploadOwner,
} from "./uploadParams";

const ID = "0d5e1a52-7c3f-4b8e-9a51-2f6f0c1b7d10";
const part = { path: "a b/50%+ü&.csv", offset: 8, size: 20 };
const paramsOf = (href: string) => new URL(href, "http://x").searchParams;

describe("the address of a part", () => {
  it("is read as it was written", () => {
    expect(parseFilePart(paramsOf(datasetPartHref(ID, part)))).toEqual(part);
    const params = paramsOf(
      entityPartHref({ kind: "OBJECT", permId: "1-1" }, ID, part),
    );
    expect(parseFilePart(params)).toEqual(part);
    expect(params.get("upload")).toBe(ID);
    expect(parseUploadOwner(params.get("owner"))).toEqual({
      kind: "OBJECT",
      permId: "1-1",
    });
  });

  it.each([
    "offset=-1&size=2",
    "offset=3&size=2",
    "offset=1",
    "offset=1&size=x",
  ])("is refused with %s", (numbers) =>
    expect(parseFilePart(new URLSearchParams(`path=a&${numbers}`))).toBeNull(),
  );
});

it("keeps paths in their folder", () => {
  for (const path of [
    "../a",
    "a/../b",
    "/a",
    "a//b",
    "a/",
    "",
    ".",
    "a\\b",
    "a\0",
  ])
    expect(isUploadPath(path), path).toBe(false);
  expect(isUploadPath("a/..b/c..d")).toBe(true);
});

it("accepts only uploads to objects and collections", () => {
  for (const owner of ["/dataset/1-1", "/space/A", "x", null])
    expect(parseUploadOwner(owner)).toBeNull();
});

it("takes only a UUID as the id of an upload", () => {
  expect(isUploadId(ID)).toBe(true);
  for (const id of ["../x", `${ID}/a`, "", null])
    expect(isUploadId(id)).toBe(false);
});
