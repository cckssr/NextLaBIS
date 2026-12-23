import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";

const DOCS_DIR = fileURLToPath(new URL("../../docs/", import.meta.url));

/**
 * Sidebar group with every page of a folder in `docs/`, sorted by
 * `sidebar.order` in the front matter. Replaces Starlight's `autogenerate`,
 * which only finds pages inside `src/content/docs/`.
 *
 * @param {string} label
 * @param {string} directory Folder in `docs/`, e.g. `modules`
 */
export function sidebarSection(label, directory) {
  const items = fs
    .readdirSync(DOCS_DIR + directory)
    .filter((name) => name.endsWith(".md"))
    .map((name) => {
      const source = fs.readFileSync(`${DOCS_DIR}${directory}/${name}`, "utf8");
      const { sidebar } = parse(source.split(/^---\r?$/m)[1]);
      const page = name.replace(/\.md$/, "");
      return {
        order: sidebar?.order ?? Infinity,
        slug: page === "index" ? directory : `${directory}/${page}`,
      };
    })
    .sort((a, b) => a.order - b.order || a.slug.localeCompare(b.slug))
    .map(({ slug }) => slug);
  return { label, items };
}
