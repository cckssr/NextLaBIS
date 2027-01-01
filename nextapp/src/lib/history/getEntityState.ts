import { runAsUser } from "@/lib/auth/getSession";
import { allMockReferenceObjects } from "@/lib/mocks/objectTypes/mockObjectTypes";
import { fetchCanEdit } from "@/lib/openbis/fetchCanEdit";
import { fetchReferenceObjects } from "@/lib/openbis/fetchReferenceObjects";
import { getOpenbisServer } from "@/lib/openbis/getOpenbisServer";
import type { ObjectReferenceOption } from "@/lib/properties/codecs/objectCodecs";
import { getPropertyLock } from "@/lib/properties/form/propertyAccess";
import type { PropertyProposal } from "@/lib/properties/form/propertyProposal";
import {
  buildState,
  getReferencedIds,
  getStateLinkedEntities,
  getValuesAt,
} from "./buildState";
import { getNames, getStoredHistory } from "./getEntityHistory";
import type { PastValuesRef } from "./historyView";
import type { EntityStateOverview, HistoryKind } from "./model";

const getReferenceObjects = async (
  permIds: readonly string[],
): Promise<ObjectReferenceOption[]> =>
  getOpenbisServer()
    ? runAsUser((session) => fetchReferenceObjects(session, permIds))
    : allMockReferenceObjects.filter(
        // Older data can have the identifier.
        ({ permId, identifier }) =>
          permIds.includes(permId) || permIds.includes(identifier),
      );

/**
 * Fetch what openBIS had stored of an entity at a time. Without an openBIS
 * server it returns mock data.
 *
 * @param time In milliseconds
 * @returns `null` if there was no such entity, or the user may not see it
 */
export async function getEntityState(
  kind: HistoryKind,
  permId: string,
  time: number,
): Promise<EntityStateOverview | null> {
  const stored = await getStoredHistory(kind, permId);
  const state = stored && buildState(stored, time);
  if (!state) return null;
  const [names, objects, mayEdit] = await Promise.all([
    getNames(getStateLinkedEntities(state)),
    getReferenceObjects(getReferencedIds(state)),
    getOpenbisServer()
      ? runAsUser((session) => fetchCanEdit(session, kind, permId))
      : true,
  ]);
  return { ...state, names, objects, canEdit: mayEdit && !stored.frozen };
}

/**
 * Fetch earlier values of properties for the form of their entity. Leaves out
 * those that were empty, and properties that cannot be edited.
 */
export async function getPastValues(
  kind: HistoryKind,
  permId: string,
  ref: PastValuesRef | null,
): Promise<PropertyProposal[]> {
  const stored = ref && (await getStoredHistory(kind, permId));
  if (!stored) return [];
  const values = getValuesAt(stored, ref.time);
  const found = stored.assignments.flatMap((assignment) => {
    const { code, dataType } = assignment.propertyType;
    const value = values[code] ?? null;
    return ref.codes.includes(code) &&
      value !== null &&
      getPropertyLock(assignment, value) === null
      ? [{ code, value, isReference: dataType === "OBJECT" }]
      : [];
  });
  return Promise.all(
    found.map(async ({ code, value, isReference }) => ({
      code,
      value,
      objects: isReference
        ? await getReferenceObjects([value].flat(2).map(String))
        : [],
    })),
  );
}
