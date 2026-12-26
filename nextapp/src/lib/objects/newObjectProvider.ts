// Mock data provider for creating objects
// This will be replaced with real openBIS API calls in Phase 2

import { toDraftKey } from "@/lib/drafts/draftKey";
import { copyableProperties } from "@/lib/entities/copyableProperties";
import { getInternalProperty } from "@/lib/entities/internalProperty";
import { commonUsers } from "@/lib/mocks/commonUsers";
import { creatableTypes, findCreatableType } from "@/lib/mocks/creatableTypes";
import { createdObjects } from "@/lib/mocks/createdObjects";
import { mockObject, permId } from "@/lib/mocks/entityBuilders";
import {
  allMockCollections,
  allMockProjects,
  getMockObjects,
} from "@/lib/mocks/mockEntities";
import {
  getMockProperties,
  withMockName,
} from "@/lib/mocks/mockEntityProperties";
import { allMockReferenceObjects } from "@/lib/mocks/objectTypes/mockObjectTypes";
import type {
  OpenbisCollection,
  OpenbisProject,
} from "@/lib/model/OpenBISModel";
import {
  codeFromFieldKey,
  findMissingMandatory,
  toFormState,
} from "@/lib/properties/form/formValues";
import type { RawPropertyValues } from "@/lib/properties/model";
import { isEmptyRawValue } from "@/lib/properties/rawPropertyValue";
import type {
  NewObject,
  ObjectCreation,
  ObjectCreationResult,
  ObjectPlace,
  ObjectTypeChoice,
} from "./model";
import { normalizeObjectCode, validateObjectCode } from "./objectCode";

type PlaceEntity = OpenbisProject | OpenbisCollection;

/** `frozen` alone protects only the project or collection itself. */
function isOpen(place: PlaceEntity): boolean {
  if (place.frozenForObjects) return false;
  if (place.kind === "PROJECT") return true;
  const project = allMockProjects.find(
    (p) => p.permId === place.project?.permId,
  );
  return project ? isOpen(project) : true;
}

const openPlaces = (): PlaceEntity[] =>
  [...allMockProjects, ...allMockCollections].filter(isOpen);

const findPlace = (id: string | undefined) =>
  openPlaces().find((place) => place.permId === id);

function toPlace(place: PlaceEntity): ObjectPlace {
  const { kind, permId, code, identifier } = place;
  const name = place.kind === "COLLECTION" ? withMockName(place).name : null;
  return { kind, permId, code, identifier, name };
}

const prefixOf = (type: { code: string; generatedCodePrefix?: string }) =>
  type.generatedCodePrefix ?? type.code.slice(0, 3);

/** See `getObjectTypeChoice`. */
export function getObjectTypeChoiceMock(placeId?: string): ObjectTypeChoice {
  const place = findPlace(placeId);
  const typesInPlace = place
    ? getMockObjects()
        .filter((o) =>
          place.kind === "COLLECTION"
            ? o.collection?.permId === place.permId
            : o.project?.permId === place.permId,
        )
        .map((o) => o.type.code)
    : [];
  let defaultType: unknown;
  if (place?.kind === "COLLECTION") {
    const { assignments, properties } = getMockProperties(place);
    defaultType = getInternalProperty(
      "DEFAULT_OBJECT_TYPE",
      assignments,
      properties,
    );
  }
  return {
    place: place ? toPlace(place) : null,
    types: creatableTypes.map(({ code, description, assignments }) => ({
      code,
      description,
      properties: assignments.map(({ propertyType: { code, label } }) => ({
        code,
        label,
      })),
      usedInPlace: typesInPlace.filter((used) => used === code).length,
      isDefault: code === defaultType,
    })),
  };
}

export interface NewObjectQuery {
  typeCode?: string;
  placeId?: string;
  sourceId?: string;
}

/** See `getNewObject`. */
export function getNewObjectMock({
  typeCode,
  placeId,
  sourceId,
}: NewObjectQuery): NewObject | null {
  const source = getMockObjects().find((o) => o.permId === sourceId);
  // Without the source, the form would silently be empty.
  if (sourceId && !source) return null;
  const type = findCreatableType(source?.type.code ?? typeCode ?? "");
  if (!type) return null;

  const { assignments } = type;
  const sourcePlace = source?.collection ?? source?.project;
  const place = findPlace(placeId ?? sourcePlace?.permId);
  return {
    type: {
      code: type.code,
      description: type.description,
      generatedCodePrefix: prefixOf(type),
    },
    assignments,
    properties: source
      ? copyableProperties(assignments, getMockProperties(source).properties)
      : {},
    referenceObjects: allMockReferenceObjects,
    places: openPlaces().map(toPlace),
    place: place ? toPlace(place) : null,
    source: source
      ? {
          permId: source.permId,
          code: source.code,
          name: withMockName(source).name,
        }
      : null,
    // Phase 2: server and user of the session
    draftKey: toDraftKey({
      instance: "mock",
      userId: commonUsers.johnDoe.userId,
      kind: "OBJECT",
      id: { draftId: source ? `copy-of-${source.permId}` : type.code },
    }),
  };
}

/** `QUA1`, `QUA2`, …: the first number that is free. */
function nextCode(prefix: string): string {
  const codes = new Set(getMockObjects().map((o) => o.code));
  let number = 1;
  while (codes.has(`${prefix}${number}`)) number++;
  return `${prefix}${number}`;
}

/** `20260301120000000-9001` */
function nextPermId(now: Date) {
  const time = now.toISOString().replace(/\D/g, "");
  return permId(`${time}-${900000 + createdObjects.length}`);
}

/** Checks what openBIS checks, then keeps the object, see `createObject`. */
export function createObjectMock(
  creation: ObjectCreation,
): ObjectCreationResult {
  const type = findCreatableType(creation.typeCode);
  if (!type) return { ok: false, formError: "Unknown object type." };
  const place = findPlace(creation.placeId);
  if (!place) {
    return {
      ok: false,
      formError: "The project or collection is frozen or does not exist.",
    };
  }

  const code =
    normalizeObjectCode(creation.code ?? "") || nextCode(prefixOf(type));
  const object = mockObject(
    place.kind === "COLLECTION" ? { collection: place } : { project: place },
    {
      permId: nextPermId(new Date()),
      code,
      type: { code: type.code, description: type.description },
      registrator: commonUsers.johnDoe,
      modifier: commonUsers.johnDoe,
      registrationDate: new Date(),
      modificationDate: new Date(),
    },
  );
  const objects = getMockObjects();
  const codeError =
    validateObjectCode(code) ??
    (objects.some((o) => o.identifier === object.identifier)
      ? `There is already an object ${code} in this project`
      : undefined);

  const { assignments } = type;
  const properties: RawPropertyValues = creation.properties;
  const propertyErrors: Record<string, string> = {};
  const state = toFormState(assignments, properties);
  for (const key of findMissingMandatory(assignments, state)) {
    propertyErrors[codeFromFieldKey(key)] = "Required";
  }
  for (const { propertyType, unique } of assignments) {
    const value = properties[propertyType.code];
    if (!unique || isEmptyRawValue(value)) continue;
    const other = objects.find(
      (o) =>
        o.type.code === type.code &&
        getMockProperties(o).properties[propertyType.code] === value,
    );
    if (other) {
      propertyErrors[propertyType.code] =
        `Has to be unique, but ${other.code} has the same value`;
    }
  }
  if (codeError || Object.keys(propertyErrors).length > 0) {
    return { ok: false, codeError, propertyErrors };
  }

  createdObjects.push({ ...object, properties });
  return { ok: true, permId: object.permId, code };
}
