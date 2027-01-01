/**
 * Generates a Markdown milestone progress report from GitHub issues:
 * milestone completion, per-epic completion (via sub-issues), work closed
 * and PRs merged in the reporting window, and work in progress / ready.
 *
 * Usage (repo root):
 *   node .github/scripts/progress-report.mjs                 # print, last 7 days
 *   node .github/scripts/progress-report.mjs --days 14
 *   node .github/scripts/progress-report.mjs --out report.md
 */
import fs from "node:fs";
import { REPO, ghList } from "./gh.mjs";

const args = process.argv.slice(2);
const argValue = (name, fallback) => {
  const i = args.indexOf(name);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
};
const days = Number(argValue("--days", "7"));
const outFile = argValue("--out", null);

const now = new Date();
const since = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
const isoDate = (d) => d.toISOString().slice(0, 10);

function bar(done, total, width = 20) {
  const ratio = total ? done / total : 0;
  const filled = Math.round(ratio * width);
  return `\`${"█".repeat(filled)}${"░".repeat(width - filled)}\` ${Math.round(ratio * 100)}%`;
}

// Titles start with "Phase N", so sorting by title gives phase order.
const milestones = ghList(`repos/${REPO}/milestones?state=all`).sort((a, b) =>
  a.title.localeCompare(b.title, undefined, { numeric: true }),
);
const epics = ghList(`repos/${REPO}/issues?state=all&labels=type:epic`).filter(
  (i) => !i.pull_request,
);
const closed = ghList(
  `search/issues?q=${encodeURIComponent(`repo:${REPO} is:issue is:closed closed:>=${isoDate(since)}`)}`,
);
const merged = ghList(
  `search/issues?q=${encodeURIComponent(`repo:${REPO} is:pr is:merged merged:>=${isoDate(since)}`)}`,
);
const inProgress = ghList(
  `repos/${REPO}/issues?state=open&labels=status:in-progress`,
).filter((i) => !i.pull_request);
const ready = ghList(
  `repos/${REPO}/issues?state=open&labels=status:ready`,
).filter((i) => !i.pull_request);

const lines = [];
const out = (s = "") => lines.push(s);

out(`# Milestone progress report: ${isoDate(now)}`);
out();
out(
  `Reporting window: ${isoDate(since)} to ${isoDate(now)} (${days} days). Generated from GitHub issues; progress counts closed issues per milestone and closed sub-issues per epic.`,
);
out();

out("## Milestones");
out();
out("| Milestone | Due | Progress | Closed / total |");
out("|---|---|---|---|");
for (const m of milestones) {
  const total = m.open_issues + m.closed_issues;
  const due = m.due_on ? isoDate(new Date(m.due_on)) : "none";
  const overdue =
    m.state === "open" &&
    m.due_on &&
    new Date(m.due_on) < now &&
    m.open_issues > 0;
  out(
    `| ${m.title}${m.state === "closed" ? " (closed)" : ""} | ${due}${overdue ? " ⚠️ overdue" : ""} | ${bar(m.closed_issues, total)} | ${m.closed_issues} / ${total} |`,
  );
}
out();

for (const m of milestones.filter((ms) => ms.state === "open")) {
  const mEpics = epics
    .filter((e) => e.milestone?.number === m.number)
    .sort((a, b) => a.number - b.number);
  if (mEpics.length === 0) continue;
  out(`## ${m.title}: epics`);
  out();
  out("| Epic | Progress | Done / features |");
  out("|---|---|---|");
  for (const e of mEpics) {
    const s = e.sub_issues_summary ?? { total: 0, completed: 0 };
    const state = e.state === "closed" ? " ✅" : "";
    out(
      `| #${e.number} ${e.title}${state} | ${bar(s.completed, s.total, 10)} | ${s.completed} / ${s.total} |`,
    );
  }
  out();
}

out(`## Closed in the last ${days} days (${closed.length})`);
out();
if (closed.length === 0) out("_None._");
for (const i of closed) {
  const reason = i.state_reason === "not_planned" ? " _(not planned)_" : "";
  out(
    `- #${i.number} ${i.title}${i.milestone ? ` · ${i.milestone.title}` : ""}${reason}`,
  );
}
out();

out(`## Pull requests merged in the last ${days} days (${merged.length})`);
out();
if (merged.length === 0) out("_None._");
for (const pr of merged) out(`- #${pr.number} ${pr.title}`);
out();

out(`## In progress (${inProgress.length})`);
out();
if (inProgress.length === 0)
  out("_None. Label active issues with `status:in-progress`._");
for (const i of inProgress)
  out(`- #${i.number} ${i.title}${i.assignee ? ` · ${i.assignee.login}` : ""}`);
out();

out(`## Ready to pick up (${ready.length})`);
out();
if (ready.length === 0)
  out("_None. Label scoped, unblocked issues with `status:ready`._");
for (const i of ready.slice(0, 20))
  out(
    `- #${i.number} ${i.title}${i.milestone ? ` · ${i.milestone.title}` : ""}`,
  );
if (ready.length > 20) out(`- … and ${ready.length - 20} more`);
out();

const report = lines.join("\n");
if (outFile) fs.writeFileSync(outFile, report + "\n");
else console.log(report);
