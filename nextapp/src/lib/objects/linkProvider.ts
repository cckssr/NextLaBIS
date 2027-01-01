// Mock data provider for the links between objects
// This will be replaced with real openBIS API calls in Phase 2

import type { EntityPatch, EntitySaveResult } from "@/lib/entities/entityPatch";
import { setMockParents } from "@/lib/mocks/createdEntities";
import { refTo } from "@/lib/mocks/entityBuilders";
import { getMockObjects } from "@/lib/mocks/mockEntities";
import { withMockName } from "@/lib/mocks/mockEntityProperties";
import type { ObjectSearchQuery, RelatedObject } from "./model";
import { toRelatedObject } from "./objectRelations";

const SEARCH_LIMIT = 50;

/** See `searchObjects`. */
export function searchObjectsMock({
  text,
  relation,
  objectTypeCode,
}: ObjectSearchQuery): RelatedObject[] {
  const words = text.toLowerCase().split(/\s+/).filter(Boolean);
  const matches = getMockObjects()
    .map((object) => {
      const related = toRelatedObject(withMockName(object), relation);
      const names = [related.code, related.name ?? ""].map((name) =>
        name.toLowerCase(),
      );
      const all = [
        ...names,
        related.identifier,
        related.objectTypeCode,
        related.permId,
      ];
      return {
        related,
        haystack: all.join(" ").toLowerCase(),
        startsWithText:
          words.length > 0 && names.some((name) => name.startsWith(words[0])),
        changed: object.modificationDate.getTime(),
      };
    })
    .filter(
      ({ related, haystack }) =>
        !related.locked &&
        (!objectTypeCode || related.objectTypeCode === objectTypeCode) &&
        words.every((word) => haystack.includes(word)),
    );
  matches.sort(
    (a, b) =>
      Number(b.startsWithText) - Number(a.startsWithText) ||
      b.changed - a.changed,
  );
  return matches.slice(0, SEARCH_LIMIT).map(({ related }) => related);
}

/**
 * Links an object to parents and children and removes such links, all or
 * nothing. Checks what openBIS checks.
 *
 * @returns Why it is not possible, or `null` after the change
 */
export function changeMockLinks(
  permId: string,
  { parents, children }: Pick<EntityPatch, "parents" | "children">,
): string | null {
  const objects = new Map<string, ReturnType<typeof getMockObjects>[number]>(
    getMockObjects().map((object) => [object.permId, object]),
  );
  const links = [
    ...(parents?.add ?? []).map((id) => [id, permId, true] as const),
    ...(parents?.remove ?? []).map((id) => [id, permId, false] as const),
    ...(children?.add ?? []).map((id) => [permId, id, true] as const),
    ...(children?.remove ?? []).map((id) => [permId, id, false] as const),
  ];

  const changed = new Map<string, Set<string>>();
  const parentIdsOf = (id: string): ReadonlySet<string> =>
    changed.get(id) ??
    new Set(objects.get(id)?.parents?.map((parent) => parent.permId));
  /** Whether `id` is the object `from`, or above it. */
  const isAbove = (id: string, from: string): boolean =>
    id === from ||
    [...parentIdsOf(from)].some((parentId) => isAbove(id, parentId));

  for (const [parentId, childId, add] of links) {
    const parent = objects.get(parentId);
    const child = objects.get(childId);
    if (!parent || !child) {
      return "An object to link does not exist any more.";
    }
    if (parent.frozenForChildren) {
      return `${parent.code} is frozen: children can be neither added nor removed.`;
    }
    if (child.frozenForParents) {
      return `${child.code} is frozen: parents can be neither added nor removed.`;
    }
    const next = new Set(parentIdsOf(childId));
    if (add) next.add(parentId);
    else next.delete(parentId);
    changed.set(childId, next);
  }
  // Only now: a removed link can make room for an added one.
  for (const [parentId, childId, add] of links) {
    if (add && isAbove(childId, parentId)) {
      const [parent, child] = [objects.get(parentId), objects.get(childId)];
      return parentId === childId
        ? `${parent?.code} cannot be linked to itself.`
        : `${parent?.code} cannot be a parent of ${child?.code}, because it already descends from it.`;
    }
  }

  for (const [childId, parentIds] of changed) {
    setMockParents(
      childId,
      [...parentIds].flatMap((id) => {
        const parent = objects.get(id);
        return parent ? [refTo(parent)] : [];
      }),
    );
  }
  return null;
}

/** See `saveEntity`. */
export function saveObjectMock(
  permId: string,
  patch: EntityPatch,
): EntitySaveResult {
  const formError = changeMockLinks(permId, patch);
  return formError ? { ok: false, formError } : { ok: true };
}
