import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { logger } from "@/lib/logging/logger";
import { readThemeFile } from "./readThemeFile";

let folder: string;

beforeEach(async () => {
  folder = await mkdtemp(path.join(tmpdir(), "branding-"));
  vi.spyOn(logger, "warn").mockImplementation(() => undefined);
});

afterEach(async () => {
  vi.restoreAllMocks();
  await rm(folder, { recursive: true });
});

const write = (text: string) =>
  writeFile(path.join(folder, "theme.json"), text);

it("has the default look without a file", async () => {
  expect(await readThemeFile(folder)).toEqual({});
  expect(logger.warn).not.toHaveBeenCalled();
});

it("reads a changed file without a restart", async () => {
  await write('{ "version": 1, "radius": "sm" }');
  expect(await readThemeFile(folder)).toEqual({ radius: "sm" });
  await write('{ "version": 1, "radius": "xl" }');
  expect(await readThemeFile(folder)).toEqual({ radius: "xl" });
});

it("reports a broken file once, not for every page", async () => {
  await write("{");
  expect(await readThemeFile(folder)).toEqual({});
  expect(await readThemeFile(folder)).toEqual({});
  expect(logger.warn).toHaveBeenCalledTimes(1);
});
