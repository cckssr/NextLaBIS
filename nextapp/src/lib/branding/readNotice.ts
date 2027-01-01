import { readFile } from "node:fs/promises";
import path from "node:path";

import { logger } from "@/lib/logging/logger";

/** The last problem, so that it is logged once, not for every page. */
let lastProblem: string | undefined;

/** Text of `notice.txt` in a branding folder; `undefined` if there is none. */
export async function readNotice(folder: string): Promise<string | undefined> {
  let text: string | undefined;
  let problem: string | undefined;
  try {
    text = await readFile(path.join(folder, "notice.txt"), "utf8");
  } catch (error) {
    // The file is optional, but it must be readable.
    if ((error as NodeJS.ErrnoException).code !== "ENOENT")
      problem = (error as Error).message;
  }
  if (problem && problem !== lastProblem)
    logger.warn("Branding: notice.txt cannot be read", undefined, { problem });
  lastProblem = problem;
  return text?.trim() || undefined;
}
