import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { expect, it, vi } from "vitest";

import { logger } from "@/lib/logging/logger";
import { parseThemeFile } from "./parseThemeFile";
import { readBrandFile, readBrandFiles } from "./readBrandFiles";
import { readNotice } from "./readNotice";

/**
 * The example is what operators copy, so it stands for every branding folder
 * in use. If a test fails, the format has changed: that needs a major version.
 */
const EXAMPLE = path.resolve(__dirname, "../../../branding-example");

it("has a valid theme.json with every entry", async () => {
  const text = await readFile(path.join(EXAMPLE, "theme.json"), "utf8");
  const { theme, problems } = parseThemeFile(text);
  expect(problems).toEqual([]);
  expect(Object.keys(theme).sort()).toEqual([
    "accent",
    "action",
    "fontFamily",
    "headingFontFamily",
    "radius",
  ]);
});

it("has only files that the app uses", async () => {
  const warn = vi.spyOn(logger, "warn");
  const files = await readBrandFiles(EXAMPLE);
  expect(warn).not.toHaveBeenCalled();
  expect(files).toMatchObject({
    logo: { src: expect.any(String), darkSrc: expect.any(String) },
    favicon: expect.any(String),
    stylesheet: expect.any(String),
  });
  for (const name of await readdir(EXAMPLE))
    if (!["theme.json", "notice.txt"].includes(name))
      expect(await readBrandFile(EXAMPLE, [name]), name).toBeDefined();
});

it("has a notice", async () => {
  expect(await readNotice(EXAMPLE)).toMatch(/^Example of a notice/);
});
