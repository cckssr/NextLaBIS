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
import type { PastValueRef } from "./historyView";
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
 * Fetch an earlier value of a property for the form of its entity.
 *
 * @returns `undefined` if there is none, or the property cannot be edited
 */
export async function getPastValue(
  kind: HistoryKind,
  permId: string,
  ref: PastValueRef | null,
): Promise<PropertyProposal | undefined> {
  const stored = ref && (await getStoredHistory(kind, permId));
  if (!stored) return undefined;
  const { code, time } = ref;
  const assignment = stored.assignments.find(
    ({ propertyType }) => propertyType.code === code,
  );
  const value = getValuesAt(stored, time)[code] ?? null;
  if (!assignment || getPropertyLock(assignment) !== null || value === null)
    return undefined;
  const objects =
    assignment.propertyType.dataType === "OBJECT"
      ? await getReferenceObjects([value].flat(2).map(String))
      : [];
  return { code, value, objects };
}
