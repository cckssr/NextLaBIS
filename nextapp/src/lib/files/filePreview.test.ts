import { expect, it } from "vitest";

import { getPreviewSource, hasPreview } from "./filePreview";

it.each([
  ["/a.PNG", "OBJECT", "AFS", "image/jpeg"],
  ["/a.tiff", "COLLECTION", "AFS", "image/jpeg"],
  ["/a.svg", "OBJECT", "FILE", "image/svg+xml"],
  ["/original/a.jpg", "DATASET", "FILE", "image/jpeg"],
] as const)("shows %s of %s", (path, kind, from, type) => {
  expect(getPreviewSource(path, kind)).toEqual({ from, type });
});

it.each([
  ["/a.tif", "OBJECT"],
  ["/a.tiff", "DATASET"],
  ["/page.html", "DATASET"],
  ["/a.constructor", "DATASET"],
  ["/png", "OBJECT"],
] as const)("does not show %s of %s", (path, kind) => {
  expect(getPreviewSource(path, kind)).toBeNull();
});

it("offers no preview of files that are too large or empty", () => {
  const offers = (size: number | undefined, kind: "OBJECT" | "DATASET") =>
    hasPreview({ path: "/a.png", size }, kind);
  expect(offers(50_000_000, "OBJECT")).toBe(true);
  expect(offers(50_000_000, "DATASET")).toBe(false);
  expect(offers(200_000_000, "OBJECT")).toBe(false);
  expect(offers(0, "OBJECT")).toBe(false);
  expect(offers(undefined, "DATASET")).toBe(false);
});
