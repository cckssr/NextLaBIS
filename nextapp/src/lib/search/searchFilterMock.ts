/** Applies the filters of the search page to mock data, as openBIS would. */
import { getMockProjects } from "@/lib/mocks/mockEntities";
import type {
  OpenbisEntity,
  OpenbisEntityKind,
} from "@/lib/model/OpenBISModel";
import type {
  RawPropertyValue,
  RawPropertyValues,
} from "@/lib/properties/model";
import { parseRawTimestamp } from "@/lib/properties/format/dateTime";
import {
  groupByRelation,
  toInstants,
  type ActiveFilter,
  type FilterCondition,
  type Range,
} from "./searchFilters";
import { PLACE_KINDS } from "./searchQuery";
import type { RelationId } from "./searchRelations";

/** Both ends belong to the range. */
const isWithin = <T extends string | number>(
  value: T,
  { from, to }: Range<T>,
) => (from === null || value >= from) && (to === null || value <= to);

/** Without fractions of a second, as the ends of a range. */
const toInstant = (date: Date) => `${date.toISOString().slice(0, 19)}+00:00`;

function isInPlace(
  entity: OpenbisEntity,
  place: { kind: OpenbisEntityKind; id: string },
): boolean {
  if (entity.kind === "SPACE") return false;
  if (place.kind === "SPACE" || place.kind === "PROJECT") {
    // The path of a space or project starts all that is in it.
    const identifiers =
      entity.kind === "DATASET"
        ? [entity.object?.identifier, entity.collection?.identifier]
        : [entity.identifier];
    if (place.kind === "SPACE")
      return identifiers.some((path) => path?.startsWith(`/${place.id}/`));
    if (entity.kind === "PROJECT") return false;
    if (entity.kind !== "DATASET") return entity.project?.permId === place.id;
    const project = getMockProjects().find((p) => p.permId === place.id);
    return identifiers.some((path) =>
      path?.startsWith(`${project?.identifier}/`),
    );
  }
  if (place.kind === "COLLECTION")
    return (
      (entity.kind === "OBJECT" || entity.kind === "DATASET") &&
      entity.collection?.permId === place.id
    );
  return false;
}

function matchesValue(
  raw: RawPropertyValue | undefined,
  dataType: string,
  condition: FilterCondition,
  timeZone: string,
  objectCodes: Codes,
): boolean {
  if (raw === null || raw === undefined) return false;
  const values = [raw].flat(2).map(String);
  switch (condition.form) {
    case "choice":
      return values.some((value) => condition.values.includes(value));
    case "numbers":
      return values.some((value) => isWithin(Number(value), condition.range));
    case "days":
      return values.some((value) => {
        if (dataType === "DATE") return isWithin(value, condition.range);
        const instant = parseRawTimestamp(value);
        return (
          instant.ok &&
          instant.value !== null &&
          isWithin(instant.value, toInstants(condition.range, timeZone))
        );
      });
    case "text":
      return values.some((value) =>
        [value, objectCodes.get(value) ?? ""].some((text) =>
          text.toLowerCase().includes(condition.text.toLowerCase()),
        ),
      );
  }
}

/** An entity as the filters need it. */
export interface MockEntity {
  entity: OpenbisEntity;
  properties: RawPropertyValues;
}

/** The permIds of the entities next to it. */
export function relatedIds(
  entity: OpenbisEntity,
  relation: RelationId,
): string[] {
  if (relation === "object")
    return entity.kind === "DATASET" && entity.object
      ? [entity.object.permId]
      : [];
  if (entity.kind !== "OBJECT" && entity.kind !== "DATASET") return [];
  const refs = relation === "parent" ? entity.parents : entity.children;
  return (refs ?? []).map(({ permId }) => permId);
}

/** Whether an entity matches all of the filters. */
export function matchesFilters(
  candidate: MockEntity,
  filters: readonly ActiveFilter[],
  timeZone: string,
  /** By permId. */
  entities: ReadonlyMap<string, MockEntity>,
): boolean {
  const objectCodes = {
    get: (permId: string) => entities.get(permId)?.entity.code,
  };
  return (
    filters
      .filter(({ field }) => !field.relation)
      .every(
        (filter) =>
          matchesFilter(candidate, filter, timeZone, objectCodes) !==
          Boolean(filter.isExcluded),
      ) &&
    groupByRelation(filters).every(({ relation, filters: own }) =>
      relatedIds(candidate.entity, relation.id).some((permId) => {
        const related = entities.get(permId);
        return related && matchesFilters(related, own, timeZone, entities);
      }),
    )
  );
}

export type Codes = Pick<ReadonlyMap<string, string>, "get">;

/** Whether an entity has what one filter asks for, also if it is excluded. */
export function matchesFilter(
  { entity, properties }: MockEntity,
  { field: { id, propertyType }, condition }: ActiveFilter,
  timeZone: string,
  objectCodes: Codes,
): boolean {
  if (propertyType)
    return matchesValue(
      properties[propertyType.code],
      propertyType.dataType,
      condition,
      timeZone,
      objectCodes,
    );
  if (condition.form === "days") {
    if (id === "modified" && entity.kind === "SPACE") return false;
    const date =
      id === "created" ? entity.registrationDate : entity.modificationDate;
    return isWithin(toInstant(date), toInstants(condition.range, timeZone));
  }
  if (condition.form === "text")
    return [entity.code, properties.$NAME].some((text) =>
      String(text ?? "")
        .toLowerCase()
        .includes(condition.text.toLowerCase()),
    );
  if (condition.form !== "choice") return false;
  const { values } = condition;
  switch (id) {
    case "type":
      return "type" in entity && values.includes(entity.type.code);
    case "tag":
      return (
        "tags" in entity &&
        (entity.tags ?? []).some((tag) => values.includes(tag))
      );
    case "by":
      return entity.registrator?.userId === values[0];
    case "changedBy":
      return "modifier" in entity && entity.modifier?.userId === values[0];
    case "space":
    case "project":
    case "collection":
      return isInPlace(entity, { kind: PLACE_KINDS[id], id: values[0] });
    default:
      return false;
  }
}
