import type { PropertyAssignment, RawPropertyValues } from "../model";
import { isEmptyRawValue } from "../rawPropertyValue";

/** Properties shown under one heading. */
export interface PropertySection {
  /** `null` for properties without a section; shown first, no heading. */
  title: string | null;
  assignments: PropertyAssignment[];
}

/**
 * Groups assignments by section. Properties are ordered by `ordinal`, and
 * sections by their first property. openBIS allows a section to be
 * interrupted by another one; its properties are still shown together, so no
 * heading appears twice.
 */
export function groupBySection(
  assignments: readonly PropertyAssignment[],
): PropertySection[] {
  const sections = new Map<string | null, PropertyAssignment[]>();
  for (const assignment of [...assignments].sort(
    (a, b) => a.ordinal - b.ordinal,
  )) {
    const title = assignment.section?.trim() || null;
    const group = sections.get(title);
    if (group) group.push(assignment);
    else sections.set(title, [assignment]);
  }
  // Below another section they would look as if they belonged to it.
  return [...sections]
    .map(([title, group]) => ({ title, assignments: group }))
    .sort((a, b) => Number(a.title !== null) - Number(b.title !== null));
}

/** Id of a section's heading, for links to it. Ids cannot contain spaces. */
export function propertySectionId(prefix: string, title: string): string {
  return `${prefix}-${title.replace(/\s+/g, "-")}`;
}

/** The assignments that have a value. */
export function withValue(
  assignments: readonly PropertyAssignment[],
  values: RawPropertyValues,
): PropertyAssignment[] {
  return assignments.filter(
    ({ propertyType }) => !isEmptyRawValue(values[propertyType.code]),
  );
}

export interface PropertySectionLink {
  id: string;
  title: string;
  /** View mode leaves the section out, because none of its fields has a value. */
  hidden: boolean;
}

/** Links to the section headings of a property form, for the page. */
export function propertySectionLinks(
  prefix: string,
  assignments: readonly PropertyAssignment[],
  values: RawPropertyValues,
): PropertySectionLink[] {
  return groupBySection(assignments).flatMap(({ title, assignments: group }) =>
    title === null
      ? []
      : [
          {
            id: propertySectionId(prefix, title),
            title,
            hidden: withValue(group, values).length === 0,
          },
        ],
  );
}
