import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { logger } from "@/lib/logging/logger";
import { readNotice } from "./readNotice";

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
  writeFile(path.join(folder, "notice.txt"), text);

it("follows the file without a restart", async () => {
  expect(await readNotice(folder)).toBeUndefined();
  await write("Test system\n");
  expect(await readNotice(folder)).toBe("Test system");
  await write(" \n");
  expect(await readNotice(folder)).toBeUndefined();
  expect(logger.warn).not.toHaveBeenCalled();
});

it("reports a file that cannot be read once", async () => {
  await mkdir(path.join(folder, "notice.txt"));
  expect(await readNotice(folder)).toBeUndefined();
  await readNotice(folder);
  expect(logger.warn).toHaveBeenCalledTimes(1);
});
