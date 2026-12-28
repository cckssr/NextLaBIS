import { entityHref, parseEntityHref } from "@/lib/utils/entityHref";
import { FILE_OWNER_KINDS, type FileId } from "./model";

// How a link names a file, and how the route `/api/files` reads it. The owner
// is written as the path of its page.

/** Address that downloads a file. */
export function fileHref({ ownerKind, ownerPermId, path }: FileId): string {
  const owner = entityHref(ownerKind, ownerPermId);
  return `/api/files?${new URLSearchParams({ owner, path })}`;
}

/** `null` if something is missing or invalid. */
export function parseFileParams(params: URLSearchParams): FileId | null {
  const owner = parseEntityHref(params.get("owner") ?? "");
  const ownerKind = FILE_OWNER_KINDS.find((kind) => kind === owner?.kind);
  const path = params.get("path");
  if (!owner || !ownerKind || !path?.startsWith("/")) return null;
  return { ownerKind, ownerPermId: owner.id, path };
}
