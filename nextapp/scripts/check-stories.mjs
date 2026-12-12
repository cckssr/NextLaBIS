/**
 * Enforces "every component has a story": each component file under
 * src/components (*.tsx, *.server.tsx, *.client.tsx) needs a sibling
 * <Name>.stories.tsx, e.g. SpaceCard.server.tsx -> SpaceCard.stories.tsx.
 *
 * Components that predate this rule are listed in stories-baseline.json.
 * The baseline may only shrink: a listed component that now has a story
 * fails the check until its entry is removed, so coverage cannot regress.
 *
 * Run from nextapp/: npm run check-stories
 */
import fs from "fs";
import path from "path";

const ROOT = "src/components";
const BASELINE_FILE = "scripts/stories-baseline.json";

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? walk(full) : [full];
  });
}

const files = walk(ROOT);
const components = files.filter(
  (f) => f.endsWith(".tsx") && !f.endsWith(".stories.tsx"),
);

function storyPathFor(component) {
  const base = path
    .basename(component)
    .replace(/(\.server|\.client)?\.tsx$/, "");
  return path.join(path.dirname(component), `${base}.stories.tsx`);
}

const baseline = new Set(
  JSON.parse(fs.readFileSync(BASELINE_FILE, "utf8")).components,
);

const missing = [];
const stale = [];
for (const component of components) {
  const hasStory = fs.existsSync(storyPathFor(component));
  const exempt = baseline.has(component);
  if (!hasStory && !exempt) missing.push(component);
  if (hasStory && exempt) stale.push(component);
}
for (const entry of baseline) {
  if (!components.includes(entry))
    stale.push(`${entry} (file no longer exists)`);
}

if (missing.length > 0) {
  console.error(
    "❌ Components without a story (add <Name>.stories.tsx next to them):",
  );
  missing.forEach((c) => console.error(`  ${c} -> ${storyPathFor(c)}`));
}
if (stale.length > 0) {
  console.error(
    `❌ Remove these entries from ${BASELINE_FILE} (story exists or file is gone):`,
  );
  stale.forEach((c) => console.error(`  ${c}`));
}
if (missing.length > 0 || stale.length > 0) process.exit(1);

const covered = components.length - baseline.size;
console.log(
  `✅ Story coverage: ${covered}/${components.length} components (${baseline.size} in baseline)`,
);
