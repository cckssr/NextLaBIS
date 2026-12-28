// Mock data provider for creating objects
// This will be replaced with real openBIS API calls in Phase 2

import { toDraftKey } from "@/lib/drafts/draftKey";
import { copyableProperties } from "@/lib/entities/copyableProperties";
import { getInternalProperty } from "@/lib/entities/internalProperty";
import type {
  EntityCreation,
  EntityCreationResult,
  EntityTypeChoice,
  NamedObject,
  NewEntity,
} from "@/lib/entities/newEntity";
import { commonUsers } from "@/lib/mocks/commonUsers";
import { creatableTypes, findCreatableType } from "@/lib/mocks/creatableTypes";
import { createdObjects, nextPermId } from "@/lib/mocks/createdEntities";
import { mockObject } from "@/lib/mocks/entityBuilders";
import {
  getMockCollections,
  getMockObjects,
  getMockProjects,
} from "@/lib/mocks/mockEntities";
import {
  getMockProperties,
  withMockName,
} from "@/lib/mocks/mockEntityProperties";
import {
  findPropertyErrors,
  toPlace,
  toTypeOption,
} from "@/lib/mocks/newEntityChecks";
import { allMockReferenceObjects } from "@/lib/mocks/objectTypes/mockObjectTypes";
import type {
  OpenbisCollection,
  OpenbisObject,
  OpenbisProject,
} from "@/lib/model/OpenBISModel";
import { changeMockLinks } from "./linkProvider";
import { loadMockRefs } from "./mockProvider";
import {
  normalizeEntityCode,
  validateEntityCode,
} from "@/lib/entities/entityCode";

/** Without those openBIS would not link the duplicate to. */
const copyableParents = (source: OpenbisObject) =>
  loadMockRefs(source.parents).filter((parent) => !parent.frozenForChildren);

type PlaceEntity = OpenbisProject | OpenbisCollection;

/** `frozen` alone protects only the project or collection itself. */
function isOpen(place: PlaceEntity): boolean {
  if (place.frozenForObjects) return false;
  if (place.kind === "PROJECT") return true;
  const project = getMockProjects().find(
    (p) => p.permId === place.project?.permId,
  );
  return project ? isOpen(project) : true;
}

const openPlaces = (): PlaceEntity[] =>
  [...getMockProjects(), ...getMockCollections()].filter(isOpen);

const findPlace = (id: string | undefined) =>
  openPlaces().find((place) => place.permId === id);

/** The object a new one is made from; `null` if it takes no children. */
const findParent = (id: string | undefined) =>
  getMockObjects().find((o) => o.permId === id && !o.frozenForChildren) ?? null;

const toNamedObject = (object: OpenbisObject): NamedObject => ({
  permId: object.permId,
  code: object.code,
  name: withMockName(object).name,
});

const prefixOf = (type: { code: string; generatedCodePrefix?: string }) =>
  type.generatedCodePrefix ?? type.code.slice(0, 3);

/** See `getObjectTypeChoice`. */
export function getObjectTypeChoiceMock(
  placeId?: string,
  parentId?: string,
): EntityTypeChoice {
  const parent = findParent(parentId);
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
    kind: "OBJECT",
    place: place ? toPlace(place) : null,
    parent: parent && toNamedObject(parent),
    types: creatableTypes.map((type) =>
      toTypeOption(type, typesInPlace, type.code === defaultType),
    ),
  };
}

export interface NewObjectQuery {
  typeCode?: string;
  placeId?: string;
  sourceId?: string;
  /** permId of the object to link as parent; not together with `sourceId`. */
  parentId?: string;
}

/** See `getNewObject`. */
export function getNewObjectMock({
  typeCode,
  placeId,
  sourceId,
  parentId,
}: NewObjectQuery): NewEntity | null {
  const source = getMockObjects().find((o) => o.permId === sourceId);
  // Without the source, the form would silently be empty.
  if (sourceId && !source) return null;
  const parent = findParent(parentId);
  if (parentId && !parent) return null;
  const type = findCreatableType(source?.type.code ?? typeCode ?? "");
  if (!type) return null;

  const { assignments } = type;
  const sourcePlace = source?.collection ?? source?.project;
  const place = findPlace(placeId ?? sourcePlace?.permId);
  return {
    kind: "OBJECT",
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
    source: source ? toNamedObject(source) : null,
    parent: parent && toNamedObject(parent),
    parents: source
      ? copyableParents(source)
      : parent
        ? [withMockName(parent)]
        : [],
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

/** Checks what openBIS checks, then keeps the object, see `createObject`. */
export function createObjectMock(
  creation: EntityCreation,
): EntityCreationResult {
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
    normalizeEntityCode(creation.code ?? "") || nextCode(prefixOf(type));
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
    validateEntityCode(code) ??
    (objects.some((o) => o.identifier === object.identifier)
      ? `There is already an object ${code} in this project`
      : undefined);

  const { properties } = creation;
  const propertyErrors = findPropertyErrors(
    type.assignments,
    properties,
    objects.filter((o) => o.type.code === type.code),
  );
  if (codeError || Object.keys(propertyErrors).length > 0) {
    return { ok: false, codeError, propertyErrors };
  }

  createdObjects.push({ ...object, properties });
  const linkError = changeMockLinks(object.permId, {
    parents: { add: creation.parents ?? [], remove: [] },
    children: { add: creation.children ?? [], remove: [] },
  });
  if (linkError) {
    createdObjects.pop();
    return { ok: false, formError: linkError };
  }
  return { ok: true, permId: object.permId, code };
}
