import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { logger } from "@/lib/logging/logger";
import { createFontFaces } from "./createFontFaces";
import { readBrandFile, readBrandFiles } from "./readBrandFiles";

let folder: string;

beforeEach(async () => {
  folder = await mkdtemp(path.join(tmpdir(), "branding-"));
  await mkdir(path.join(folder, "fonts"));
  vi.spyOn(logger, "warn").mockImplementation(() => undefined);
});

afterEach(async () => {
  vi.restoreAllMocks();
  await rm(folder, { recursive: true });
});

const add = (...names: string[]) =>
  Promise.all(names.map((name) => writeFile(path.join(folder, name), name)));

it("finds logo, icon, and fonts", async () => {
  await add("logo.svg", "logo.png", "logo-dark.png", "favicon.ico");
  await add("fonts/Nunito.woff2", "fonts/Source Serif 4-700-italic.woff2");
  const files = await readBrandFiles(folder);
  expect(files).toEqual({
    logo: {
      src: expect.stringMatching(/^\/api\/branding\/logo\.svg\?v=\w+$/),
      darkSrc: expect.stringContaining("/logo-dark.png?"),
    },
    favicon: expect.stringContaining("/favicon.ico?"),
    fonts: [
      {
        family: "Nunito",
        weight: "100 900",
        style: "normal",
        url: expect.stringContaining("/fonts/Nunito.woff2?"),
      },
      {
        family: "Source Serif 4",
        weight: "700",
        style: "italic",
        url: expect.stringContaining("/Source%20Serif%204-700-italic.woff2?"),
      },
    ],
  });
  expect(createFontFaces(files.fonts)).toContain('font-family:"Source Serif 4"');
  expect(logger.warn).not.toHaveBeenCalled();
});

it("has the default files in an empty folder", async () => {
  expect(await readBrandFiles(folder)).toEqual({ fonts: [] });
});

it("reports a missing folder once", async () => {
  const missing = path.join(folder, "missing");
  expect(await readBrandFiles(missing)).toEqual({ fonts: [] });
  await readBrandFiles(missing);
  expect(logger.warn).toHaveBeenCalledTimes(1);
});

it("reports a font that it cannot use", async () => {
  await add("fonts/Nunito.ttf");
  expect((await readBrandFiles(folder)).fonts).toEqual([]);
  expect(logger.warn).toHaveBeenCalledOnce();
});

it("serves the known files only", async () => {
  await add("logo.svg", "theme.json", "notes.txt", "fonts/Nunito.woff2");
  expect(await readBrandFile(folder, ["logo.svg"])).toEqual({
    content: Buffer.from("logo.svg"),
    contentType: "image/svg+xml",
  });
  expect(
    (await readBrandFile(folder, ["fonts", "Nunito.woff2"]))?.contentType,
  ).toBe("font/woff2");
  for (const parts of [
    ["theme.json"],
    ["notes.txt"],
    ["favicon.ico"],
    ["..", "logo.svg"],
    ["fonts", "../logo.svg"],
    ["fonts", "..", "logo.svg"],
    ["../logo.svg"],
    [],
  ])
    expect(await readBrandFile(folder, parts)).toBeUndefined();
});
