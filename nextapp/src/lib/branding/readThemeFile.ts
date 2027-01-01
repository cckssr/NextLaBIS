import { readFile } from "node:fs/promises";
import path from "node:path";

import { logger } from "@/lib/logging/logger";
import type { BrandTheme } from "./model";
import { parseThemeFile } from "./parseThemeFile";

const FILE = "theme.json";

/** The last file read, so that its problems are logged once, not per page. */
let last: { key: string; theme: BrandTheme } | undefined;

function isMissing(error: unknown): boolean {
  return (error as NodeJS.ErrnoException).code === "ENOENT";
}

/** The theme in a branding folder; empty if there is none or it is broken. */
export async function readThemeFile(folder: string): Promise<BrandTheme> {
  const file = path.join(folder, FILE);
  let text: string | undefined;
  let error: unknown;
  try {
    text = await readFile(file, "utf8");
  } catch (reason) {
    // The file is optional, but it must be readable.
    if (!isMissing(reason)) error = reason;
  }

  const key = JSON.stringify([file, text, String(error)]);
  if (last?.key === key) return last.theme;
  const { theme, problems } =
    text === undefined ? { theme: {}, problems: [] } : parseThemeFile(text);
  last = { key, theme };
  if (error) logger.warn("Branding: theme.json cannot be read", error);
  if (problems.length > 0)
    logger.warn("Branding: check theme.json", undefined, {
      file,
      problems: problems.join("; "),
    });
  return theme;
}
