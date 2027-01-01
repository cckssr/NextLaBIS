/**
 * Minimal GitHub API helpers on top of the `gh` CLI (authenticated locally
 * via `gh auth login`, in Actions via the GH_TOKEN env var).
 */
import { execFileSync } from "node:child_process";

/** Repository as "owner/name": GITHUB_REPOSITORY in Actions, else the current checkout. */
export const REPO =
  process.env.GITHUB_REPOSITORY ||
  execFileSync(
    "gh",
    ["repo", "view", "--json", "nameWithOwner", "--jq", ".nameWithOwner"],
    {
      encoding: "utf8",
    },
  ).trim();

/** GET a single resource. */
export function ghGet(path) {
  const out = execFileSync("gh", ["api", path], {
    encoding: "utf8",
    maxBuffer: 64 << 20,
  });
  return JSON.parse(out);
}

/** GET all pages of a list endpoint and return one flat array. */
export function ghList(path) {
  const sep = path.includes("?") ? "&" : "?";
  const out = execFileSync(
    "gh",
    ["api", "--paginate", "--slurp", `${path}${sep}per_page=100`],
    {
      encoding: "utf8",
      maxBuffer: 256 << 20,
    },
  );
  // Search endpoints return { items: [...] } per page; list endpoints return arrays.
  return JSON.parse(out).flatMap((page) =>
    Array.isArray(page) ? page : (page.items ?? []),
  );
}

/** PATCH a resource with JSON fields. */
export function ghPatch(path, fields) {
  execFileSync("gh", ["api", "--method", "PATCH", path, "--input", "-"], {
    input: JSON.stringify(fields),
    encoding: "utf8",
  });
}
