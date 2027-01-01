/**
 * Copies each epic's milestone to its sub-issues (recursively), so that
 * milestone progress reflects finished features instead of finished epics.
 *
 * Only sub-issues WITHOUT a milestone are changed; a milestone set by hand
 * is never overwritten (reported as "kept" instead).
 *
 * Usage (repo root):
 *   node .github/scripts/sync-milestones.mjs --dry-run   # show changes only
 *   node .github/scripts/sync-milestones.mjs             # apply
 */
import { REPO, ghList, ghPatch } from "./gh.mjs";

const dryRun = process.argv.includes("--dry-run");

const epics = ghList(`repos/${REPO}/issues?state=all&labels=type:epic`).filter(
  (issue) => issue.milestone && !issue.pull_request,
);

let assigned = 0;
let kept = 0;
const seen = new Set();

function sync(parent, milestone, depth) {
  for (const child of ghList(
    `repos/${REPO}/issues/${parent.number}/sub_issues`,
  )) {
    if (seen.has(child.number)) continue;
    seen.add(child.number);
    const indent = "  ".repeat(depth);
    if (!child.milestone) {
      console.log(
        `${indent}+ #${child.number} -> "${milestone.title}"  ${child.title}`,
      );
      if (!dryRun)
        ghPatch(`repos/${REPO}/issues/${child.number}`, {
          milestone: milestone.number,
        });
      assigned++;
    } else if (child.milestone.number !== milestone.number) {
      console.log(
        `${indent}= #${child.number} keeps "${child.milestone.title}"  ${child.title}`,
      );
      kept++;
    }
    sync(child, milestone, depth + 1);
  }
}

for (const epic of epics) {
  console.log(`#${epic.number} ${epic.title}  [${epic.milestone.title}]`);
  sync(epic, epic.milestone, 1);
}

console.log(
  `\n${dryRun ? "[dry-run] would assign" : "Assigned"} ${assigned} milestone(s); ` +
    `${kept} sub-issue(s) keep a different, manually set milestone. ${epics.length} epics scanned.`,
);
