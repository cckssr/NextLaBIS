import {
  DESCRIPTION_PROPERTY,
  toDescriptionValues,
} from "@/lib/entities/descriptionProperty";
import type {
  EntityPatch,
  EntitySaveResult,
  RelationPatch,
} from "@/lib/entities/entityPatch";
import type { OpenbisEntityKind } from "@/lib/model/OpenBISModel";
import { isSamePropertyValue } from "@/lib/properties/form/formValues";
import type {
  PropertyAssignment,
  RawPropertyValues,
} from "@/lib/properties/model";
import { hasEmbeddedImage, toCleanHtml } from "@/lib/richText/safeHtml";
import { isRichTextProperty } from "@/lib/richText/richTextValue";
import type { ProjectDto, SampleDto, SpaceDto } from "./dto";
import { createDtoReader } from "./dtoReader";
import { ENTITY_REQUESTS, sendUpdate, toPermId } from "./entityRequests";
import { OpenbisError } from "./OpenbisError";
import { callOpenbis, dto, type OpenbisSession } from "./rpc";
import { toSaveFailure } from "./saveFailure";
import { toAssignments, toProperties } from "./toModel";

const IMAGE_ERROR =
  "openBIS does not accept images inside the text. Remove them, then save again.";

/** The values in openBIS now. The description counts as a property. */
interface StoredValues {
  assignments: readonly PropertyAssignment[];
  values: RawPropertyValues;
}

/** @throws OpenbisError `notFound` */
export async function fetchStoredValues(
  session: OpenbisSession,
  kind: OpenbisEntityKind,
  permId: string,
): Promise<StoredValues> {
  const { get, editedValues } = ENTITY_REQUESTS[kind];
  const result = await callOpenbis<Record<string, object>>(session, get, [
    [toPermId(kind, permId)],
    editedValues,
  ]);
  const [entity] = Object.values(result);
  if (!entity)
    throw new OpenbisError("notFound", "The entity to save was not found");

  if (kind === "SPACE" || kind === "PROJECT") {
    const { description } = entity as SpaceDto | ProjectDto;
    return {
      assignments: DESCRIPTION_PROPERTY.assignments,
      values: toDescriptionValues(description),
    };
  }
  const reader = createDtoReader(result);
  // All kinds with properties have them in the same shape.
  const withProperties = entity as SampleDto;
  return {
    assignments: toAssignments(reader, withProperties.type),
    values: toProperties(reader, withProperties),
  };
}

/**
 * Properties that someone else changed since the user loaded them, with their
 * value now. It is no conflict if both chose the same value.
 */
function findConflicts(
  { assignments, values }: StoredValues,
  changed: RawPropertyValues,
  before: RawPropertyValues,
): RawPropertyValues {
  const conflicts: RawPropertyValues = {};
  for (const { propertyType } of assignments) {
    const { code } = propertyType;
    if (!(code in changed)) continue;
    const isSame = (value: RawPropertyValues[string]) =>
      isSamePropertyValue(propertyType, values[code], value);
    if (!isSame(before[code]) && !isSame(changed[code]))
      conflicts[code] = values[code] ?? null;
  }
  return conflicts;
}

/**
 * The rich text among the changed values, cleaned as the ELN does before it
 * writes, because the API stores everything as it comes (decision 16).
 */
function cleanRichText(
  assignments: readonly PropertyAssignment[],
  changed: RawPropertyValues,
): Record<string, string> {
  const cleaned: Record<string, string> = {};
  for (const { propertyType } of assignments) {
    const value = changed[propertyType.code];
    if (isRichTextProperty(propertyType) && typeof value === "string")
      cleaned[propertyType.code] = toCleanHtml(value);
  }
  return cleaned;
}

/** Only what was added and removed: a list can lack hidden objects. */
const toListUpdate = ({ add, remove }: RelationPatch) =>
  dto("common.update.IdListUpdateValue", {
    actions: [
      ["common.update.ListUpdateActionRemove", remove] as const,
      ["common.update.ListUpdateActionAdd", add] as const,
    ]
      .filter(([, permIds]) => permIds.length > 0)
      .map(([type, permIds]) =>
        dto(type, { items: permIds.map((id) => toPermId("OBJECT", id)) }),
      ),
  });

/**
 * Saves the changes of an entity in one update: all of them, or none.
 *
 * openBIS lets the last write win without a word. So the values are loaded
 * again first, and nothing is written if someone else changed one of them
 * (decision 15). Between loading and writing, a few milliseconds remain.
 *
 * @returns Why it was not saved, if the user can do something about it
 * @throws OpenbisError `session` or `server`
 */
export async function updateEntity(
  session: OpenbisSession,
  kind: OpenbisEntityKind,
  permId: string,
  patch: EntityPatch,
): Promise<EntitySaveResult> {
  const { parents, children, description, before = {} } = patch;
  let changed: RawPropertyValues =
    description !== undefined
      ? toDescriptionValues(description)
      : (patch.properties ?? {});
  try {
    if (Object.keys(changed).length > 0) {
      const stored = await fetchStoredValues(session, kind, permId);
      const conflicts = findConflicts(stored, changed, before);
      if (Object.keys(conflicts).length > 0)
        return { ok: false, propertyConflicts: conflicts };

      const richText = cleanRichText(stored.assignments, changed);
      const withImage = Object.entries(richText).filter(([, html]) =>
        hasEmbeddedImage(html),
      );
      if (withImage.length > 0)
        return {
          ok: false,
          propertyErrors: Object.fromEntries(
            withImage.map(([code]) => [code, IMAGE_ERROR]),
          ),
        };
      changed = { ...changed, ...richText };
    }

    await sendUpdate(session, kind, permId, {
      ...(patch.properties && { properties: changed }),
      ...(description !== undefined && {
        description: dto("common.update.FieldUpdateValue", {
          isModified: true,
          value: changed[DESCRIPTION_PROPERTY.code],
        }),
      }),
      ...(parents && { parentIds: toListUpdate(parents) }),
      ...(children && { childIds: toListUpdate(children) }),
    });
    return { ok: true };
  } catch (error) {
    return toSaveFailure(error, changed);
  }
}
