import path from "node:path";
import { fileURLToPath } from "node:url";

const DOCS_DIR = fileURLToPath(new URL("../../docs", import.meta.url));
const REPO_DIR = path.dirname(DOCS_DIR);
const EXTERNAL = /^([a-z][a-z0-9+.-]*:|#|\/)/i;

/**
 * Pages link to each other with relative file paths (`../glossary.md#types`),
 * which work on GitHub. This rewrites them for the site: links to another
 * page become its URL, links to any other file in the repository point to
 * GitHub.
 *
 * @param {{ base: string, repoUrl: string, branch: string }} options
 */
export function remarkDocLinks({ base, repoUrl, branch }) {
  return (tree, file) => {
    const pageDir = path.dirname(file.path);
    visitLinks(tree, (node) => {
      if (EXTERNAL.test(node.url)) return;
      const [target, hash] = node.url.split("#");
      const absolute = path.resolve(pageDir, target);
      const suffix = hash ? `#${hash}` : "";
      const inDocs = path.relative(DOCS_DIR, absolute);

      if (!inDocs.startsWith("..") && /\.mdx?$/.test(absolute)) {
        const slug = inDocs
          .split(path.sep)
          .join("/")
          .replace(/\.mdx?$/, "")
          .replace(/(^|\/)index$/, "$1")
          .replace(/\/$/, "");
        node.url = `${base}/${slug ? `${slug}/` : ""}${suffix}`;
      } else {
        const inRepo = path.relative(REPO_DIR, absolute).split(path.sep).join("/");
        node.url = `${repoUrl}/blob/${branch}/${inRepo}${suffix}`;
      }
    });
  };
}

function visitLinks(node, visit) {
  if (node.type === "link" || node.type === "definition") visit(node);
  node.children?.forEach((child) => visitLinks(child, visit));
}
