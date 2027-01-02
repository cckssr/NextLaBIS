// Mock data provider for the trash
// Without an openBIS server, it has what was deleted since the server started

import { ownsDeletion, trash } from "@/lib/mocks/createdEntities";
import { OpenbisError } from "@/lib/openbis/OpenbisError";
import type { TrashEntry } from "./trash";

/** See `getTrash`. */
export const getTrashMock = (): TrashEntry[] =>
  [...trash.values()].map(({ entry }) => entry).reverse();

/** See `deleteForGood`. */
export function deleteForGoodMock(ids: readonly string[]): string[] {
  const unknown = ids.find((id) => !trash.has(id));
  if (unknown) throw new OpenbisError("notFound", `No deletion ${unknown}`);
  const blockedBy = [...trash.keys()].filter(
    (other) =>
      !ids.includes(other) && ids.some((id) => ownsDeletion(id, other)),
  );
  // The entities stay hidden, but nothing can bring them back.
  if (blockedBy.length === 0) ids.forEach((id) => trash.delete(id));
  return blockedBy;
}
