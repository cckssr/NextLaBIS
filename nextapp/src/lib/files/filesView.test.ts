import { expect, it } from "vitest";

import { filesHref, parseFilesHref } from "./filesView";

it.each([
  ["", null],
  ["/spectra", null],
  ["", "/a.csv"],
  ["/run 1/50%/Größe #2?", "/run 1/50%/Größe #2?/x & y/a+b.csv"],
])("writes and reads folder %j with file %j", (folder, file) => {
  const url = new URL(filesHref("OBJECT", "1-1", folder, file), "http://a");
  expect(url.pathname.startsWith("/object/1-1/files")).toBe(true);
  expect(parseFilesHref(url.pathname, url.searchParams)).toEqual({
    folder,
    file,
  });
});

it("leaves out a file that is not in the folder", () => {
  expect(filesHref("DATASET", "1-1", "/a", "/b.csv")).toBe(
    "/dataset/1-1/files/a",
  );
});

it("reads an address that is not encoded correctly", () => {
  const { folder } = parseFilesHref(
    "/object/1/files/50%",
    new URLSearchParams(),
  );
  expect(folder).toBe("/50%");
});
