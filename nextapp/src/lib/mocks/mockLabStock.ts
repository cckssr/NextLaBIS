/**
 * The space LAB: instruments, chemicals and devices that `OBJECT` properties
 * of the mock objects point to. Built from the reference options of the object
 * types, so every link of a property leads to a page.
 */
import type { ObjectReferenceOption } from "@/lib/properties/objectCodecs";
import type { SpaceOverview } from "@/lib/spaces/model";
import type { OpenbisObject } from "../model/OpenBISModel";
import { commonUsers } from "./commonUsers";
import {
  mockObject,
  mockProject,
  mockSpace,
  permId,
  refTo,
} from "./entityBuilders";
import { allObjectsFlat } from "./mockCollectionObjects";
import { instrumentsType } from "./objectTypes/instruments";
import type { MockObjectType } from "./objectTypes/MockObjectType";
import { allMockReferenceObjects } from "./objectTypes/mockObjectTypes";

const registered = new Date("2022-03-01T09:00:00Z");
const byGarcia = {
  registrator: commonUsers.mariaGarcia,
  modifier: commonUsers.mariaGarcia,
};

const space = mockSpace({
  code: "LAB",
  description: "Instruments, chemicals and devices shared by all projects.",
  registrator: commonUsers.mariaGarcia,
  registrationDate: registered,
  modificationDate: registered,
});

const stock = allMockReferenceObjects.filter(({ identifier }) =>
  identifier.startsWith("/LAB/"),
);

/** `/LAB/EQUIPMENT/SMU_01` → `EQUIPMENT` */
const projectCodeOf = ({ identifier }: ObjectReferenceOption) =>
  identifier.split("/")[2];

const projects = [...new Set(stock.map(projectCodeOf))].map((code, index) =>
  mockProject(space, {
    ...byGarcia,
    code,
    permId: permId(`20220301090000${100 + index}-${9500 + index}`),
    registrationDate: registered,
    modificationDate: registered,
    numberOfCollections: 0,
    numberOfObjects: stock.filter((o) => projectCodeOf(o) === code).length,
  }),
);

export const labStockOverview: SpaceOverview = { space, projects };

/** A permId starts with the time of registration: `20260110101500017-7017`. */
function registrationOf(id: string): Date {
  const [year, month, day, hour, minute, second] = (
    id.match(/^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})/) ?? []
  )
    .slice(1)
    .map(Number);
  return new Date(Date.UTC(year, month - 1, day, hour, minute, second));
}

export const labStockObjects: OpenbisObject[] = stock.map((option) => {
  const date = registrationOf(option.permId);
  return mockObject(
    { project: projects.find((p) => p.code === projectCodeOf(option)) },
    {
      ...byGarcia,
      code: option.code,
      permId: permId(option.permId),
      type: { code: option.objectTypeCode },
      registrationDate: date,
      modificationDate: date,
      children: allObjectsFlat
        .filter((o) => o.parents?.some((p) => p.permId === option.permId))
        .map(refTo),
    },
  );
});

/**
 * Assignments and values of an object in LAB. Instruments have the ones of
 * `INSTRUMENT`, everything else only a name.
 */
export function findLabStockType(
  object: OpenbisObject,
): Pick<MockObjectType, "assignments" | "values"> | undefined {
  const option = stock.find((o) => o.permId === object.permId);
  if (!option) return undefined;
  if (instrumentsType.values[object.code]) return instrumentsType;
  return {
    assignments: instrumentsType.assignments.filter(
      ({ propertyType }) => propertyType.code === "NAME",
    ),
    values: { [object.code]: option.name ? { NAME: option.name } : {} },
  };
}
