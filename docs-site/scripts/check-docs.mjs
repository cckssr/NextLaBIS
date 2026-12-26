/**
 * Checks the documentation against the repository:
 *
 * - relative links lead to an existing file and heading,
 * - repository paths in backticks exist, also in the .mdx pages of Storybook,
 * - links to Storybook pages lead to an existing component or page,
 * - every module folder is covered by a page (`covers` in the front matter),
 * - pages are written impersonally (no "you", "we", "our"),
 * - time-dependent statements are only on the status page, also not in the
 *   .mdx pages of Storybook,
 * - Mermaid diagrams parse and use only the roles of diagrams.css,
 * - decision records are complete, uniquely numbered and listed,
 * - every feature in the feature list links to an issue or says there is none,
 *   and every epic is listed in the epic overview.
 *
 * With `--changed <base>`, it also warns about pages whose covered code
 * changed since <base> while the page did not. Warnings never fail.
 *
 * Run from docs-site/: npm run check-docs [-- --changed origin/develop]
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import GithubSlugger from "github-slugger";
import { JSDOM } from "jsdom";
import { parse } from "yaml";

const REPO = fileURLToPath(new URL("../..", import.meta.url));
const ENTRY_POINTS = [
  "README.md",
  "CONTRIBUTING.md",
  "CLAUDE.md",
  "AGENTS.md",
  "nextapp/README.md",
  "docs-site/README.md",
];
/** Folders whose direct subfolders each need a page. */
const MODULE_ROOTS = ["nextapp/src/components", "nextapp/src/lib"];
/** Folders that need a page as a whole. */
const MODULES = ["nextapp/src/app", "nextapp/src/types"];
/** Pages about status and plans, and dated records; see checkTimeless. */
const TIME_DEPENDENT = /^docs\/(status|epics|ui-feature-list|decisions\/.+)\.md$/;
const ADR_SECTIONS = ["Context", "Decision", "Consequences"];
const ADR_STATUS = ["proposed", "accepted", "superseded", "deprecated"];

const DIAGRAM_ROLES = ["ui", "logic", "state", "external", "problem", "outside"];

// Mermaid needs a DOM to parse flowcharts, and looks for it when it loads.
globalThis.window = new JSDOM("").window;
globalThis.document = window.document;
const { default: mermaid } = await import("mermaid");

const errors = [];
const inRepo = (file) => path.join(REPO, file);
const exists = (file) => fs.existsSync(inRepo(file));

function walk(dir) {
  return fs
    .readdirSync(inRepo(dir), { withFileTypes: true })
    .flatMap((entry) => {
      const file = path.posix.join(dir, entry.name);
      return entry.isDirectory() ? walk(file) : [file];
    });
}

function readPage(file) {
  const source = fs.readFileSync(inRepo(file), "utf8").replace(/\r\n/g, "\n");
  const match = source.match(/^---\n([\s\S]*?)\n---\n/);
  const body = match ? source.slice(match[0].length) : source;
  // Blank out code blocks but keep the line count for error messages.
  const text = body.replace(/^( *)(```+)[\s\S]*?^\1\2 *$/gm, (block) =>
    block.replace(/[^\n]/g, ""),
  );
  const slugger = new GithubSlugger();
  const headings = [...text.matchAll(/^#{1,6} +(.+?) *#*$/gm)].map((m) => m[1]);
  return {
    file,
    data: match ? parse(match[1]) : {},
    offset: match ? match[0].split("\n").length - 1 : 0,
    body,
    text,
    headings,
    anchors: new Set(headings.map((h) => slugger.slug(plainText(h)))),
  };
}

function plainText(markdown) {
  return markdown.replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/[`*]/g, "");
}

const docFiles = walk("docs").filter((file) => /\.mdx?$/.test(file));
const docs = docFiles.map(readPage);
const pages = [...docs, ...ENTRY_POINTS.filter(exists).map(readPage)];
const pageByFile = new Map(pages.map((page) => [page.file, page]));

function report(page, index, message) {
  const line = page.offset + page.text.slice(0, index).split("\n").length;
  errors.push(`${page.file}:${line}: ${message}`);
}

function checkLinks(page) {
  // Inline code can contain brackets that look like links.
  const text = page.text.replace(/`[^`\n]*`/g, (code) => " ".repeat(code.length));
  for (const match of text.matchAll(/\]\(<?([^)>\s]+)>?(?:\s+"[^"]*")?\)/g)) {
    const url = match[1];
    if (/^([a-z][a-z0-9+.-]*:|\/)/i.test(url)) continue;
    const [target, anchor] = url.split("#");
    const file = target
      ? path.posix.join(path.posix.dirname(page.file), decodeURI(target))
      : page.file;
    if (!exists(file)) {
      report(page, match.index, `link to missing file ${url}`);
    } else if (anchor && /\.mdx?$/.test(file)) {
      const targetPage = pageByFile.get(file) ?? readPage(file);
      if (!targetPage.anchors.has(anchor))
        report(page, match.index, `link to missing heading ${url}`);
    }
  }
}

function checkPaths(page) {
  const pattern = /`((?:nextapp|docs|docs-site|\.github)\/[^`\s]*)`/g;
  for (const match of page.text.matchAll(pattern)) {
    // Placeholders and globs, e.g. nextapp/src/lib/<domain>/*.ts
    if (/[<>*…]|NNNN/.test(match[1])) continue;
    if (!exists(match[1]))
      report(page, match.index, `path does not exist: ${match[1]}`);
  }
}

/** Pages of Storybook name files relative to nextapp/src. */
function checkStorybookPaths(page) {
  for (const match of page.text.matchAll(/`((?:app|components|lib)\/[^`\s]*)`/g)) {
    if (/[<>*…]/.test(match[1])) continue;
    if (!exists(`nextapp/src/${match[1]}`))
      report(page, match.index, `path does not exist: nextapp/src/${match[1]}`);
  }
}

/** Ids of all components and pages, derived from their title as Storybook does. */
function readStorybookIds(files) {
  const ids = new Set();
  for (const file of files) {
    const pattern = file.endsWith(".mdx")
      ? /<Meta\s+title="([^"]+)"/
      : /^  title: "([^"]+)"/m;
    const title = fs.readFileSync(inRepo(file), "utf8").match(pattern)?.[1];
    if (title)
      ids.add(title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""));
  }
  return ids;
}

/** Links such as `?path=/docs/shared-tagpill--docs`, in pages and in code. */
function checkStorybookLinks(file, ids) {
  const source = fs.readFileSync(inRepo(file), "utf8");
  for (const match of source.matchAll(/\?path=\/(?:docs|story)\/([a-z0-9-]+?)--/g)) {
    if (ids.has(match[1])) continue;
    const line = source.slice(0, match.index).split("\n").length;
    errors.push(`${file}:${line}: link to missing Storybook page ${match[1]}`);
  }
}

async function checkDiagrams(page) {
  let count = 0;
  for (const match of page.body.matchAll(/^```mermaid\n([\s\S]*?)^```/gm)) {
    count++;
    const line = page.offset + page.body.slice(0, match.index).split("\n").length;
    const problem = (message) =>
      errors.push(`${page.file}:${line}: diagram: ${message}`);
    try {
      await mermaid.parse(match[1]);
    } catch (error) {
      problem(`does not parse: ${error.message}`);
    }
    for (const [, role] of match[1].matchAll(/:::([\w-]+)/g))
      if (!DIAGRAM_ROLES.includes(role)) problem(`unknown role "${role}"`);
    if (/^\s*(classDef|style|linkStyle)\s/m.test(match[1]))
      problem("sets its own colours, use a role instead");
  }
  return count;
}

/** The text of a page without inline code and quotations. */
function proseOf(page) {
  return page.text.replace(/`[^`\n]*`|"[^"\n]*"/g, (quoted) =>
    " ".repeat(quoted.length),
  );
}

/** What works or is missing changes with progress: one page for all of it. */
function checkTimeless(page) {
  if (TIME_DEPENDENT.test(page.file)) return;
  const pattern =
    /\b(yet|currently|so far|for now|at the moment|planned|in progress|in review|not (built|implemented|decided)|TODO)\b/gi;
  for (const match of proseOf(page).matchAll(pattern))
    report(
      page,
      match.index,
      `time-dependent: "${match[0]}" (belongs in docs/status.md or an issue)`,
    );
}

function checkKnownGaps() {
  const page = pageByFile.get("docs/status.md");
  const start = page.text.indexOf("## Known gaps");
  const end = page.text.indexOf("\n## ", start + 1);
  const rows = page.text.slice(start, end).matchAll(/^\| (?!Gap |---).+$/gm);
  for (const match of rows)
    if (!/\[#\d+\]\(|\| no issue yet \|/.test(match[0]))
      report(page, start + match.index, `gap without issue: ${match[0]}`);
}

/** Direct address outside code and quotations. */
function checkStyle(page) {
  const text = proseOf(page);
  for (const match of text.matchAll(/\b(you|your|yours|we|our|ours)\b/gi))
    report(page, match.index, `direct address: "${match[0]}"`);
}

function checkCoverage() {
  const covered = [];
  for (const page of docs) {
    for (const entry of page.data.covers ?? []) {
      covered.push(entry);
      if (!exists(entry))
        errors.push(`${page.file}: covers a missing path: ${entry}`);
    }
  }
  const modules = [
    ...MODULES,
    ...MODULE_ROOTS.flatMap((root) =>
      fs
        .readdirSync(inRepo(root), { withFileTypes: true })
        .filter((entry) => entry.isDirectory())
        .map((entry) => `${root}/${entry.name}`),
    ),
  ];
  for (const module of modules) {
    if (!covered.some((entry) => isInside(module, entry)))
      errors.push(
        `${module}: no page covers this module (add it to "covers" of a page in docs/modules/)`,
      );
  }
  return modules.length;
}

function isInside(file, folder) {
  return file === folder || file.startsWith(`${folder}/`);
}

function checkDecisions() {
  const index = fs.readFileSync(inRepo("docs/decisions/index.md"), "utf8");
  const records = docs.filter(
    (page) =>
      page.file.startsWith("docs/decisions/") &&
      page.file !== "docs/decisions/index.md",
  );
  const numbers = new Map();
  for (const { file, data, headings } of records) {
    const name = path.posix.basename(file);
    const number = name.match(/^(\d{4})-[a-z0-9-]+\.md$/)?.[1];
    if (!number) {
      errors.push(`${file}: name must be NNNN-short-title.md`);
      continue;
    }
    if (numbers.has(number))
      errors.push(`${file}: number already used by ${numbers.get(number)}`);
    numbers.set(number, file);
    if (!String(data.title).startsWith(`${Number(number)}. `))
      errors.push(`${file}: title must start with "${Number(number)}. "`);
    if (!ADR_STATUS.includes(data.status))
      errors.push(`${file}: status must be one of ${ADR_STATUS.join(", ")}`);
    if (!data.date) errors.push(`${file}: date is missing`);
    for (const section of ADR_SECTIONS)
      if (!headings.includes(section))
        errors.push(`${file}: section "${section}" is missing`);
    const row = index.split("\n").find((line) => line.includes(`(${name})`));
    if (!row)
      errors.push(`${file}: not listed in docs/decisions/index.md`);
    else if (!row.includes(data.status))
      errors.push(`${file}: docs/decisions/index.md shows another status`);
  }
  return records.length;
}

function checkFeatureList() {
  const page = pageByFile.get("docs/ui-feature-list.md");
  // Top-level items only; crossed-out ones are not going to be built.
  for (const match of page.text.matchAll(/^- (?!~~).+$/gm)) {
    if (!/\(\[#\d+\]\(|\(no issue yet\)/.test(match[0]))
      report(page, match.index, `feature without issue link: ${match[0]}`);
  }

  const overview = pageByFile.get("docs/epics.md").text;
  for (const match of page.text.matchAll(/^Epic: \[#(\d+)\]/gm))
    if (!overview.includes(`[#${match[1]}](`))
      report(page, match.index, `epic #${match[1]} is missing in docs/epics.md`);
}

function warnAboutChanges(base) {
  const changed = execFileSync(
    "git",
    ["diff", "--name-only", `${base}...HEAD`],
    { cwd: REPO, encoding: "utf8" },
  )
    .split("\n")
    .filter(Boolean);
  const warnings = [];
  for (const { file, data } of docs) {
    if (changed.includes(file)) continue;
    const code = changed.filter(
      (name) =>
        !name.endsWith(".stories.tsx") &&
        (data.covers ?? []).some((entry) => isInside(name, entry)),
    );
    if (code.length > 0) warnings.push({ file, code });
  }
  if (warnings.length === 0) return;

  const list = warnings.map(
    ({ file, code }) => `${file} (${code.length} covered file(s) changed)`,
  );
  console.warn("⚠️  Covered code changed, is the page still correct?");
  list.forEach((item) => console.warn(`  ${item}`));
  if (process.env.GITHUB_ACTIONS)
    warnings.forEach(({ file, code }) =>
      console.log(
        `::warning file=${file}::Covered code changed (${code.slice(0, 3).join(", ")}${code.length > 3 ? ", …" : ""}). Is this page still correct?`,
      ),
    );
  if (process.env.GITHUB_STEP_SUMMARY)
    fs.appendFileSync(
      process.env.GITHUB_STEP_SUMMARY,
      `### Are these pages still correct?\n\n${list.map((item) => `- ${item}`).join("\n")}\n`,
    );
}

for (const page of pages) {
  checkLinks(page);
  checkPaths(page);
}
const appFiles = walk("nextapp/src").filter((file) => /\.(tsx?|mdx)$/.test(file));
const storybookPages = appFiles
  .filter((file) => file.endsWith(".mdx"))
  .map(readPage);
storybookPages.forEach(checkStorybookPaths);
const storybookIds = readStorybookIds(
  appFiles.filter((file) => /\.(stories\.tsx|mdx)$/.test(file)),
);
for (const file of [...appFiles, ...pages.map((page) => page.file)])
  checkStorybookLinks(file, storybookIds);
docs.forEach(checkStyle);
[...docs, ...storybookPages].forEach(checkTimeless);
checkKnownGaps();
let diagramCount = 0;
for (const page of docs) diagramCount += await checkDiagrams(page);
const moduleCount = checkCoverage();
const decisionCount = checkDecisions();
checkFeatureList();

const baseIndex = process.argv.indexOf("--changed");
if (baseIndex !== -1) warnAboutChanges(process.argv[baseIndex + 1]);

if (errors.length > 0) {
  console.error("❌ Documentation problems found:");
  errors.forEach((error) => console.error(`  ${error}`));
  process.exit(1);
}
console.log(
  `✅ Documentation: ${docs.length} pages, ${diagramCount} diagrams, ${moduleCount} modules covered, ${decisionCount} decision records`,
);
