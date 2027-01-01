/** The properties of a type while an administrator edits them. */
import { groupBySection } from "@/lib/properties/form/formSections";
import type {
  PropertyAssignment,
  PropertyTypeDefinition,
} from "@/lib/properties/model";
import { toTypeFields, UNIQUE_ERROR, type TypeField } from "./typeFields";

export interface EditedField {
  assignment: PropertyAssignment;
  /** Goes with the next save. */
  isRemoved: boolean;
}

export interface EditedSection {
  /** Stays while the section gets another name. */
  id: string;
  /** Empty for the first one, which has the properties without a section. */
  title: string;
  fields: EditedField[];
}

/** The section without a name. It is always there, and always the first. */
export const UNTITLED = "untitled";

const codeOf = ({ assignment }: EditedField) => assignment.propertyType.code;

export function toEditedSections(
  assignments: readonly PropertyAssignment[],
): EditedSection[] {
  const sections = groupBySection(assignments).map(
    ({ title, assignments: group }) => ({
      id: title === null ? UNTITLED : `section-${title}`,
      title: title ?? "",
      fields: group.map((assignment) => ({ assignment, isRemoved: false })),
    }),
  );
  return sections[0]?.id === UNTITLED
    ? sections
    : [{ id: UNTITLED, title: "", fields: [] }, ...sections];
}

/** The type as it would be after saving. */
export const toEditedAssignments = (
  sections: readonly EditedSection[],
): PropertyAssignment[] =>
  sections
    .flatMap(({ title, fields }) =>
      fields
        .filter(({ isRemoved }) => !isRemoved)
        .map(({ assignment }) => ({
          ...assignment,
          section: title.trim() || undefined,
        })),
    )
    .map((assignment, index) => ({ ...assignment, ordinal: index + 1 }));

/** Replaces one field; the others stay the same objects. */
export const changeField = (
  sections: readonly EditedSection[],
  code: string,
  change: (field: EditedField) => EditedField,
): EditedSection[] =>
  sections.map((section) =>
    section.fields.some((field) => codeOf(field) === code)
      ? {
          ...section,
          fields: section.fields.map((field) =>
            codeOf(field) === code ? change(field) : field,
          ),
        }
      : section,
  );

/** Takes a field out of the list: one that openBIS does not know yet. */
export const dropField = (
  sections: readonly EditedSection[],
  code: string,
): EditedSection[] =>
  sections.map((section) => ({
    ...section,
    fields: section.fields.filter((field) => codeOf(field) !== code),
  }));

/**
 * Moves a field in front of the one at `index` of a section. An internal one
 * stays in its section, as openBIS demands.
 */
export function moveField(
  sections: EditedSection[],
  code: string,
  sectionId: string,
  index: number,
): EditedSection[] {
  const from = sections.find(({ fields }) =>
    fields.some((field) => codeOf(field) === code),
  );
  const field = from?.fields.find((f) => codeOf(f) === code);
  if (!from || !field) return sections;
  if (field.assignment.managedInternally && from.id !== sectionId)
    return sections;
  return dropField(sections, code).map((section) =>
    section.id === sectionId
      ? { ...section, fields: section.fields.toSpliced(index, 0, field) }
      : section,
  );
}

/** Moves a field one place up (-1) or down (1), also into the next section. */
export function stepField(
  sections: EditedSection[],
  code: string,
  step: -1 | 1,
): EditedSection[] {
  const at = sections.findIndex(({ fields }) =>
    fields.some((field) => codeOf(field) === code),
  );
  if (at === -1) return sections;
  const { id, fields } = sections[at];
  const index = fields.findIndex((field) => codeOf(field) === code) + step;
  if (index >= 0 && index < fields.length)
    return moveField(sections, code, id, index);
  const next = sections[at + step];
  if (!next) return sections;
  return moveField(
    sections,
    code,
    next.id,
    step === 1 ? 0 : next.fields.length,
  );
}

/** Moves a section past its neighbour; the one without a name stays first. */
export function stepSection(
  sections: EditedSection[],
  id: string,
  step: -1 | 1,
): EditedSection[] {
  const at = sections.findIndex((section) => section.id === id);
  const to = at + step;
  if (at < 1 || to < 1 || to >= sections.length) return sections;
  return sections.toSpliced(at, 1).toSpliced(to, 0, sections[at]);
}

/** Removes only the heading: the fields go to the section above. */
export function dissolveSection(
  sections: EditedSection[],
  id: string,
): EditedSection[] {
  const at = sections.findIndex((section) => section.id === id);
  if (at < 1) return sections;
  const { fields } = sections[at];
  return sections
    .map((section, index) =>
      index === at - 1
        ? { ...section, fields: [...section.fields, ...fields] }
        : section,
    )
    .toSpliced(at, 1);
}

/** openBIS refuses to move an internal property to another section. */
export const isSectionLocked = ({ fields }: EditedSection) =>
  fields.some(({ assignment }) => assignment.managedInternally);

/** A name for a new section that no other one has. */
export function newSectionTitle(sections: readonly EditedSection[]): string {
  const titles = new Set(sections.map(({ title }) => title.trim()));
  for (let number = 1; ; number++) {
    const title = number === 1 ? "New section" : `New section ${number}`;
    if (!titles.has(title)) return title;
  }
}

/** Why a section cannot have its name, or `null`. */
export function getSectionError(
  sections: readonly EditedSection[],
  { id, title }: EditedSection,
): string | null {
  if (id === UNTITLED) return null;
  if (!title.trim()) return "Enter a name";
  return sections.some((s) => s.id !== id && s.title.trim() === title.trim())
    ? "Another section has this name"
    : null;
}

/** Why a pattern cannot be saved, or `null`. openBIS 7 checks the rest. */
export function getPatternError({
  pattern,
  patternType = "NONE",
}: Pick<PropertyAssignment, "pattern" | "patternType">): string | null {
  if (patternType === "NONE") return null;
  if (!pattern?.trim()) return "Enter a value";
  return patternType === "VALUES" && !pattern.includes('"')
    ? 'Put each value in quotation marks: "low", "high"'
    : null;
}

/** openBIS checks patterns only for data types that are one plain text. */
export const canHavePattern = ({ dataType }: PropertyTypeDefinition) =>
  !dataType.startsWith("ARRAY_") &&
  !["OBJECT", "BOOLEAN", "CONTROLLEDVOCABULARY", "JSON", "XML"].includes(
    dataType,
  );

/**
 * What the user should know about the settings of a property, although openBIS
 * may accept them.
 *
 * @param stored The property before the change; none if it is new
 * @param entityCount Entities of the type
 */
export function getFieldWarning(
  assignment: PropertyAssignment,
  stored: PropertyAssignment | undefined,
  entityCount: number,
): string | null {
  const { mandatory, showInEditView, unique = false, plugin } = assignment;
  if (assignment.managedInternally) return null;
  if (stored && entityCount > 0 && (stored.unique ?? false) !== unique)
    return UNIQUE_ERROR;
  return mandatory && !showInEditView && !plugin
    ? "Mandatory, but not in the edit form: only an import can create entities of this type"
    : null;
}

export interface FieldChange {
  code: string;
  label: string;
  kind: "added" | "removed" | "changed" | "moved";
}

/** What differs from the stored type, a field that was only moved as well. */
export function findFieldChanges(
  base: readonly PropertyAssignment[],
  sections: readonly EditedSection[],
): FieldChange[] {
  const before = new Map(toTypeFields(base).map((f) => [f.code, f]));
  const all = sections.flatMap(({ fields }) => fields);
  const after = toTypeFields(toEditedAssignments(sections));
  const kept = after.filter(({ code }) => before.has(code));
  const moved = findMoved(
    [...before.keys()].filter((code) => kept.some((f) => f.code === code)),
    kept.map(({ code }) => code),
  );
  return all.flatMap((field): FieldChange[] => {
    const { code, label } = field.assignment.propertyType;
    if (field.isRemoved) return [{ code, label, kind: "removed" }];
    const old = before.get(code);
    if (!old) return [{ code, label, kind: "added" }];
    const now = after.find((f) => f.code === code);
    const isChanged = (Object.keys(old) as (keyof TypeField)[]).some(
      (key) => old[key] !== now?.[key],
    );
    if (isChanged) return [{ code, label, kind: "changed" }];
    return moved.has(code) ? [{ code, label, kind: "moved" }] : [];
  });
}

/**
 * The fewest codes that have to move to get from one order to the other: all
 * but the longest common subsequence.
 */
function findMoved(before: string[], after: string[]): Set<string> {
  const places = after.map((code) => before.indexOf(code));
  // Longest increasing run that ends at each place.
  const lengths: number[] = [];
  const previous: number[] = [];
  let last = -1;
  places.forEach((place, i) => {
    lengths[i] = 1;
    previous[i] = -1;
    for (let j = 0; j < i; j++)
      if (places[j] < place && lengths[j] + 1 > lengths[i]) {
        lengths[i] = lengths[j] + 1;
        previous[i] = j;
      }
    if (last === -1 || lengths[i] > lengths[last]) last = i;
  });
  const moved = new Set(after);
  for (let i = last; i !== -1; i = previous[i]) moved.delete(after[i]);
  return moved;
}
