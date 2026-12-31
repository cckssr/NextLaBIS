import { callOpenbis, dto, type OpenbisSession } from "@/lib/openbis/rpc";
import { createTestSpace, type TestSpace } from "./testSpace";

const REASON = { reason: "Test of the search" };

/** The properties of the test objects, one for each data type. */
export const DATA_TYPES = {
  TEXT: "VARCHAR",
  NOTE: "MULTILINE_VARCHAR",
  COUNT: "INTEGER",
  VALUE: "REAL",
  FLAG: "BOOLEAN",
  DAY: "DATE",
  TIME: "TIMESTAMP",
  TERM: "CONTROLLEDVOCABULARY",
  LINK: "SAMPLE",
} as const;
export type TestProperty = keyof typeof DATA_TYPES;

/** Codes and labels have no word in common. */
const TERMS = { T_ONE: "Cadmium", T_TWO: "Zinc oxide", T_THREE: "Gold" };

/** `LINK` and `parents` name codes of objects that are before it in the list. */
export interface TestObject {
  code: string;
  values: Partial<Record<TestProperty, string>>;
  /** Not in the collection `COLLECTION`. */
  isLoose?: boolean;
  parents?: string[];
}

/** Objects of a type of their own, in a space of their own. */
export interface SearchData {
  /** Starts all codes on the server; no other entity has it. */
  prefix: string;
  space: TestSpace;
  collectionId: string;
  typeCode: string;
  propertyCode: (property: TestProperty) => string;
  /** permId by code. */
  ids: Record<string, string>;
  /** Deletes the space, the type, its properties, and the vocabulary. */
  remove: () => Promise<void>;
}

/** Creates the objects. Needs an administrator of the server. */
export async function createSearchData(
  session: OpenbisSession,
  testObjects: readonly TestObject[],
): Promise<SearchData> {
  const space = await createTestSpace(session, "SEARCH");
  const prefix = `${space.code}_T`;
  const properties = Object.keys(DATA_TYPES) as TestProperty[];
  const propertyCode = (property: TestProperty) => `${prefix}.${property}`;
  const typeId = dto("entitytype.id.EntityTypePermId", {
    permId: prefix,
    entityKind: "SAMPLE",
  });
  const propertyId = (property: TestProperty) =>
    dto("property.id.PropertyTypePermId", { permId: propertyCode(property) });
  const vocabularyId = dto("vocabulary.id.VocabularyPermId", {
    permId: prefix,
  });

  const remove = async () => {
    await space.remove();
    await callOpenbis(session, "deleteSampleTypes", [
      [typeId],
      dto("sample.delete.SampleTypeDeletionOptions", REASON),
    ]);
    await callOpenbis(session, "deletePropertyTypes", [
      properties.map(propertyId),
      dto("property.delete.PropertyTypeDeletionOptions", REASON),
    ]);
    await callOpenbis(session, "deleteVocabularies", [
      [vocabularyId],
      dto("vocabulary.delete.VocabularyDeletionOptions", REASON),
    ]);
  };

  await callOpenbis(session, "createVocabularies", [
    [
      dto("vocabulary.create.VocabularyCreation", {
        code: prefix,
        terms: Object.entries(TERMS).map(([code, label]) =>
          dto("vocabulary.create.VocabularyTermCreation", { code, label }),
        ),
      }),
    ],
  ]);
  await callOpenbis(session, "createPropertyTypes", [
    properties.map((property) =>
      dto("property.create.PropertyTypeCreation", {
        code: propertyCode(property),
        label: `Label ${property}`,
        description: "Test of the search",
        dataType: DATA_TYPES[property],
        ...(property === "TERM" && { vocabularyId }),
      }),
    ),
  ]);
  await callOpenbis(session, "createSampleTypes", [
    [
      dto("sample.create.SampleTypeCreation", {
        code: prefix,
        generatedCodePrefix: "T",
        propertyAssignments: properties.map((property) =>
          dto("property.create.PropertyAssignmentCreation", {
            propertyTypeId: propertyId(property),
          }),
        ),
      }),
    ],
  ]);
  const projectId = dto("project.id.ProjectPermId", {
    permId: space.projectId,
  });
  const [{ permId: collectionId }] = await callOpenbis<{ permId: string }[]>(
    session,
    "createExperiments",
    [
      [
        dto("experiment.create.ExperimentCreation", {
          typeId: dto("entitytype.id.EntityTypePermId", {
            permId: "UNKNOWN",
            entityKind: "EXPERIMENT",
          }),
          projectId,
          code: "COLLECTION",
        }),
      ],
    ],
  );

  const ids: Record<string, string> = {};
  // One after the other: a link needs the permId, and the dates differ.
  for (const { code, values, isLoose, parents = [] } of testObjects) {
    const [{ permId }] = await callOpenbis<{ permId: string }[]>(
      session,
      "createSamples",
      [
        [
          dto("sample.create.SampleCreation", {
            typeId,
            code,
            spaceId: dto("space.id.SpacePermId", { permId: space.code }),
            projectId,
            ...(!isLoose && {
              experimentId: dto("experiment.id.ExperimentPermId", {
                permId: collectionId,
              }),
            }),
            parentIds: parents.map((parent) =>
              dto("sample.id.SamplePermId", { permId: ids[parent] }),
            ),
            properties: Object.fromEntries(
              Object.entries(values).map(([property, value]) => [
                propertyCode(property as TestProperty),
                property === "LINK" ? ids[value] : value,
              ]),
            ),
          }),
        ],
      ],
    );
    ids[code] = permId;
  }
  return {
    prefix,
    space,
    collectionId,
    typeCode: prefix,
    propertyCode,
    ids,
    remove,
  };
}
