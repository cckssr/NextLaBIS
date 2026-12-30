// Turns a page of docs/ into a Markdown file of its own: the title becomes a
// heading, and links to other pages lead to the website.
//
//   node build-guide.mjs <page> <address of the website>
import { readFileSync } from "node:fs";
import { relative, resolve } from "node:path";

const [page, site] = process.argv.slice(2);
const docs = resolve(import.meta.dirname, "../docs");
const [, frontMatter, content] = readFileSync(page, "utf8").split(/^---$/m, 3);
const title = /^title: (.+)$/m.exec(frontMatter)[1];

const body = content
  // Notes of Starlight.
  .replace(/^:::\w+(?:\[(.+)\])?\n([\s\S]*?)^:::$/gm, (_, heading, text) =>
    [heading && `**${heading}**`, text.trim()]
      .filter(Boolean)
      .join(" ")
      .replace(/^/gm, "> "),
  )
  .replace(/\]\(([^):#]+)\.md(#[^)]*)?\)/g, (_, target, hash = "") => {
    const path = relative(docs, resolve(page, "..", target));
    return `](${site}/${path.toLowerCase()}/${hash})`;
  });
process.stdout.write(`# ${title}\n\n${body.trimStart()}`);
