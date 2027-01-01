import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";

import { logger } from "@/lib/logging/logger";
import type { BrandFiles, BrandFont } from "./model";

const FONT_FOLDER = "fonts";

/** Types that the app serves from the branding folder, by file extension. */
const CONTENT_TYPES: Record<string, string> = {
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".css": "text/css; charset=utf-8",
};

/** All names that the app serves; anything else in the folder stays private. */
const LOGO = /^logo\.(svg|png)$/;
const DARK_LOGO = /^logo-dark\.(svg|png)$/;
const FAVICON = /^favicon\.(svg|png|ico)$/;
const STYLESHEET = /^custom\.css$/;
/** `Nunito.woff2` with all weights, or one weight and style: `Nunito-700-italic.woff2`. */
const FONT = /^([\p{L}\p{N}][\p{L}\p{N} _]*)(?:-([1-9]00))?(-italic)?\.woff2$/u;

/** The last problem, so that it is logged once, not for every page. */
let lastProblem: string | undefined;

function isServed(parts: readonly string[]): boolean {
  const [first, second] = parts;
  if (parts.length === 1)
    return [LOGO, DARK_LOGO, FAVICON, STYLESHEET].some((name) => name.test(first));
  return parts.length === 2 && first === FONT_FOLDER && FONT.test(second);
}

async function listFiles(folder: string): Promise<string[]> {
  return (await readdir(folder)).sort();
}

/** The logo, the icon, and the fonts in a branding folder. */
export async function readBrandFiles(folder: string): Promise<BrandFiles> {
  let names: string[] = [];
  let problem: string | undefined;
  try {
    names = await listFiles(folder);
  } catch (error) {
    problem = `the folder cannot be read: ${(error as Error).message}`;
  }

  /** Address with the time of the last change, so browsers can keep the file. */
  async function toUrl(...parts: string[]): Promise<string> {
    const { mtimeMs } = await stat(path.join(folder, ...parts));
    const address = parts.map(encodeURIComponent).join("/");
    return `/api/branding/${address}?v=${Math.round(mtimeMs).toString(36)}`;
  }

  async function find(pattern: RegExp): Promise<string | undefined> {
    // With several, the last one in the alphabet: an SVG before a PNG.
    const name = names.findLast((candidate) => pattern.test(candidate));
    return name && toUrl(name);
  }

  async function findFonts(): Promise<BrandFont[]> {
    if (!names.includes(FONT_FOLDER)) return [];
    const files = await listFiles(path.join(folder, FONT_FOLDER));
    const ignored = files.filter((name) => !FONT.test(name));
    if (ignored.length > 0)
      problem = `fonts with an unknown name or type: ${ignored.join(", ")}`;
    return Promise.all(
      files.flatMap((name) => {
        const match = FONT.exec(name);
        if (!match) return [];
        const [, family, weight = "100 900", italic] = match;
        return toUrl(FONT_FOLDER, name).then((url) => ({
          family,
          weight,
          style: italic ? ("italic" as const) : ("normal" as const),
          url,
        }));
      }),
    );
  }

  let files: BrandFiles = { fonts: [] };
  try {
    const [logo, darkLogo, favicon, stylesheet, fonts] = await Promise.all([
      find(LOGO),
      find(DARK_LOGO),
      find(FAVICON),
      find(STYLESHEET),
      findFonts(),
    ]);
    files = { ...(logo && { logo: { src: logo, darkSrc: darkLogo } }), fonts };
    if (favicon) files.favicon = favicon;
    if (stylesheet) files.stylesheet = stylesheet;
    if (darkLogo && !logo) problem = "logo-dark needs a logo for the light scheme";
  } catch (error) {
    problem = `a file cannot be read: ${(error as Error).message}`;
  }

  if (problem && problem !== lastProblem)
    logger.warn("Branding: check the folder", undefined, { folder, problem });
  lastProblem = problem;
  return files;
}

/** Content and type of a file that the app serves, else `undefined`. */
export async function readBrandFile(
  folder: string,
  parts: readonly string[],
): Promise<{ content: Buffer<ArrayBuffer>; contentType: string } | undefined> {
  // Only the known names, so nothing outside the folder can be reached.
  if (!isServed(parts)) return undefined;
  const file = path.join(folder, ...parts);
  try {
    return {
      content: await readFile(file),
      contentType: CONTENT_TYPES[path.extname(file)],
    };
  } catch {
    return undefined;
  }
}
