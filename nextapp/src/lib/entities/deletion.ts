import { formatCount } from "@/lib/utils/pluralize";
import type { OpenbisEntityKind } from "@/lib/model/OpenBISModel";

/** openBIS has no trash for them, and deletes only empty ones. */
export const isDeletedForGood = (kind: OpenbisEntityKind) =>
  kind === "PROJECT" || kind === "SPACE";

/** `{ object: 0, dataset: 3 }` → `["3 datasets"]` */
export const countContents = (counts: Record<string, number>): string[] =>
  Object.entries(counts)
    .filter(([, count]) => count > 0)
    .map(([noun, count]) => formatCount(count, noun));
