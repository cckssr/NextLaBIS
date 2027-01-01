/** The filters of the search page: which there are, and what a value means. */
import { ENTITY_KIND_LABELS } from "@/lib/entities/entityKindLabels";
import type { OpenbisEntityKind, PersonRef } from "@/lib/model/OpenBISModel";
import {
  parseDateText,
  parseTimestampText,
} from "@/lib/properties/format/dateTime";
import type {
  PropertyAssignment,
  PropertyDataType,
  PropertyTypeDefinition,
  RawPropertyValues,
} from "@/lib/properties/model";
import { formatUserName } from "@/lib/utils/userFunctions";
import type { ChoiceSource, SearchOptions } from "./model";
import {
  EXCLUDED_SIGN,
  hasTypes,
  isOfKind,
  isPlaceFilter,
  PLACE_KINDS,
  PROPERTY_PREFIX,
  SEARCH_KINDS,
  type SearchFilter,
  type SearchQuery,
} from "./searchQuery";
import { relationPrefix, relationsOf, type Relation } from "./searchRelations";
import { MAX_SEARCH_LENGTH } from "./searchWords";

/** How a filter is entered. */
export type FilterForm = "choice" | "numbers" | "days" | "text";

export interface FilterChoice {
  value: string;
  label: string;
}

/** A filter the user can set. */
export interface FilterField {
  /** As in `SearchFilter`. */
  id: string;
  label: string;
  form: FilterForm;
  /** For a choice. */
  choices?: FilterChoice[];
  /** Where to load the choices from, as only those that are set are there. */
  choiceSource?: ChoiceSource;
  /** The choices could not be loaded. */
  hasFailed?: boolean;
  /** Several choices; one of them has to match. */
  isMultiple?: boolean;
  /** What to enter, if the label does not say it. */
  hint?: string;
  /** For a property. */
  propertyType?: PropertyTypeDefinition;
  /** Results that match can be left out instead. */
  canExclude?: boolean;
  /** It is about an entity next to the result; `label` names both. */
  relation?: Relation;
  /** The label without the relation. */
  ownLabel?: string;
}

/** Both ends belong to it; `null` for an open one. */
export interface Range<T> {
  from: T | null;
  to: T | null;
}

/** What a filter asks for. */
export type FilterCondition =
  | { form: "choice"; values: string[] }
  | { form: "numbers"; range: Range<number> }
  | { form: "days"; range: Range<string> }
  | { form: "text"; text: string };

/** A filter that can be applied. */
export interface ActiveFilter {
  field: FilterField;
  condition: FilterCondition;
  /** Only what does not match is found. */
  isExcluded?: boolean;
}

/** The properties that the results show, because a filter is about them. */
export const propertyCodesOf = (filters: readonly ActiveFilter[]) =>
  columnsOf(filters).flatMap(({ propertyType }) => propertyType?.code ?? []);

/** Columns for the searched properties, and for others that the user chose. */
export const withColumns = (
  searched: readonly FilterField[],
  chosen: readonly PropertyTypeDefinition[],
): FilterField[] => [
  ...searched,
  ...chosen
    .map((propertyType): FilterField => ({
      id: `${PROPERTY_PREFIX}${propertyType.code}`,
      label: propertyType.label,
      form: "text",
      propertyType,
    }))
    .filter(({ id }) => !searched.some((field) => field.id === id)),
];

/** Those of them that are properties of the results. */
export const columnsOf = (filters: readonly ActiveFilter[]): FilterField[] =>
  filters
    .map(({ field }) => field)
    .filter(({ relation, propertyType }) => propertyType && !relation);

export const pickValues = (
  properties: RawPropertyValues,
  codes: readonly string[],
): RawPropertyValues =>
  Object.fromEntries(codes.map((code) => [code, properties[code]]));

/**
 * Whether entities of a kind can match, while another one is chosen: they have
 * none of its types, properties, and relations.
 */
export const canMatch = (
  kind: OpenbisEntityKind,
  filters: readonly ActiveFilter[],
  chosenKind: OpenbisEntityKind | null,
) =>
  kind === chosenKind ||
  filters.every(
    ({ field, isExcluded }) =>
      !isOfKind(field.id) && (!isExcluded || hasTypes(kind)),
  );

/**
 * The filters about related entities, together for each relation, because the
 * same parent has to match all of them. They read like filters for that parent.
 */
export function groupByRelation(filters: readonly ActiveFilter[]) {
  const groups = new Map<
    string,
    { relation: Relation; filters: ActiveFilter[] }
  >();
  for (const { field, ...filter } of filters) {
    const { relation, ...ownField } = field;
    if (!relation) continue;
    const group = groups.get(relation.id) ?? { relation, filters: [] };
    const id = field.id.slice(relationPrefix(field.id).length);
    group.filters.push({ ...filter, field: { ...ownField, id } });
    groups.set(relation.id, group);
  }
  return [...groups.values()];
}

/** `null`: openBIS does not search these values. */
const PROPERTY_FORMS: Record<PropertyDataType, FilterForm | null> = {
  INTEGER: "numbers",
  REAL: "numbers",
  BOOLEAN: "choice",
  CONTROLLEDVOCABULARY: "choice",
  DATE: "days",
  TIMESTAMP: "days",
  VARCHAR: "text",
  MULTILINE_VARCHAR: "text",
  HYPERLINK: "text",
  XML: "text",
  JSON: "text",
  OBJECT: "text",
  MATERIAL: null,
  ARRAY_INTEGER: null,
  ARRAY_REAL: null,
  ARRAY_STRING: null,
  ARRAY_TIMESTAMP: null,
};

const BOOLEAN_CHOICES = [
  { value: "true", label: "Yes" },
  { value: "false", label: "No" },
];

export function toPropertyField({
  propertyType,
}: Pick<PropertyAssignment, "propertyType">): FilterField[] {
  const { code, label, dataType, vocabularyTerms = [] } = propertyType;
  const form = PROPERTY_FORMS[dataType];
  if (form === null) return [];
  const field = { id: `${PROPERTY_PREFIX}${code}`, label, form, propertyType };
  if (dataType === "BOOLEAN") return [{ ...field, choices: BOOLEAN_CHOICES }];
  if (dataType === "OBJECT")
    return [{ ...field, hint: "Code of the linked object" }];
  if (form !== "choice") return [field];
  const choices = vocabularyTerms.map((term) => ({
    value: term.code,
    label: term.label,
  }));
  return [{ ...field, choices, isMultiple: true }];
}

/** The properties that every one of the types has. */
export function commonAssignments(
  types: readonly (readonly PropertyAssignment[])[],
): PropertyAssignment[] {
  const [first = [], ...others] = types;
  return first.filter(({ propertyType: { code } }) =>
    others.every((assignments) =>
      assignments.some(({ propertyType }) => propertyType.code === code),
    ),
  );
}

export function toPersonChoice(person: PersonRef): FilterChoice {
  const name = formatUserName(person);
  return {
    value: person.userId,
    label: name === person.userId ? name : `${name} (${person.userId})`,
  };
}

/** With the path, as projects and collections in several places can have one code. */
export const toPlaceChoice = ({
  permId,
  code,
  identifier,
}: SearchOptions["places"][number]): FilterChoice => ({
  value: permId,
  label: identifier ?? code,
});

const PLACE_LABELS = {
  space: "Space",
  project: "Project",
  collection: "Collection",
};

/** Where the entities of a kind can be. */
const PLACE_FILTERS: Record<OpenbisEntityKind, (keyof typeof PLACE_KINDS)[]> = {
  SPACE: [],
  PROJECT: ["space"],
  COLLECTION: ["space", "project"],
  OBJECT: ["space", "project", "collection"],
  DATASET: ["space", "project", "collection"],
};

/**
 * A filter for a project or collection with only the choices in the space and
 * project that are set. A chosen one stays, so that it can be seen.
 */
export function narrowPlaces(
  field: FilterField,
  fields: readonly FilterField[],
  filters: readonly SearchFilter[],
): FilterField {
  if (!isPlaceFilter(field.id)) return field;
  const valueOf = (id: string) => filters.find((f) => f.id === id)?.value ?? "";
  const labelOf = (id: string) =>
    fields
      .find((f) => f.id === id)
      ?.choices?.find(({ value }) => value === valueOf(id))?.label;
  const space = field.id === "space" ? undefined : labelOf("space");
  const project = field.id === "collection" ? labelOf("project") : undefined;
  const paths = [
    ...(space ? [`/${space}/`] : []),
    ...(project ? [`${project}/`] : []),
  ];
  const chosen = splitExcluded(valueOf(field.id)).value;
  return {
    ...field,
    choices: field.choices?.filter(
      ({ value, label }) =>
        value === chosen || paths.every((path) => label.startsWith(path)),
    ),
  };
}

/**
 * All filters for the entities of a kind, those of all kinds first. Without a
 * kind, for the one that is shown first.
 */
export function getFilterFields(
  chosenKind: OpenbisEntityKind | null,
  { types, assignments, related, places, tags, persons }: SearchOptions,
): FilterField[] {
  const kind = chosenKind ?? SEARCH_KINDS[0];
  const isTyped = hasTypes(kind);
  const personChoices = persons.map(toPersonChoice);
  const choice = (
    id: string,
    label: string,
    choices: FilterChoice[],
    isMultiple = false,
  ): FilterField => ({ id, label, form: "choice", choices, isMultiple });
  const typeField = (ofKind: keyof typeof types, label: string) =>
    choice(
      "type",
      label,
      types[ofKind].map(({ code }) => ({ value: code, label: code })),
      true,
    );
  const ofRelation = (relation: Relation) =>
    [
      typeField(relation.kind, "Type"),
      { id: "text", label: "Code or name", form: "text" } as const,
      ...(related[relation.id] ?? []).flatMap(toPropertyField),
    ].map((field) => ({
      ...field,
      id: `${relation.id}.${field.id}`,
      label: `${relation.label} › ${field.label}`,
      ownLabel: field.label,
      relation,
    }));
  const fields: FilterField[] = [
    ...(isTyped ? [typeField(kind, `${ENTITY_KIND_LABELS[kind]} type`)] : []),
    ...PLACE_FILTERS[kind].map((id) => ({
      ...choice(
        id,
        PLACE_LABELS[id],
        places
          .filter((place) => place.kind === PLACE_KINDS[id])
          .map(toPlaceChoice),
      ),
      choiceSource: id,
    })),
    ...(isTyped
      ? [
          choice(
            "tag",
            "Tag",
            tags.map((tag) => ({ value: tag, label: tag })),
            true,
          ),
        ]
      : []),
    { id: "created", label: "Creation date", form: "days" },
    { ...choice("by", "Created by", personChoices), choiceSource: "persons" },
    ...(kind === "SPACE"
      ? []
      : [
          { id: "modified", label: "Modification date", form: "days" } as const,
          {
            ...choice("changedBy", "Modified by", personChoices),
            choiceSource: "persons",
          } as const,
        ]),
    ...(isTyped ? assignments.flatMap(toPropertyField) : []),
    ...relationsOf(kind).flatMap(ofRelation),
  ];
  return fields.map((field) => ({
    ...field,
    // openBIS ignores that a search is negated for the others.
    canExclude: isTyped && !field.relation,
  }));
}

/**
 * Whether a value names what must not match (`!2..8`), and the value itself. A
 * text that starts with one of the signs has a `=` in front.
 */
export const splitExcluded = (value: string) => ({
  isExcluded: value.startsWith(EXCLUDED_SIGN),
  value: value.replace(/^[!=]/, ""),
});

/** The other way round. */
export function joinExcluded(isExcluded: boolean, value: string): string {
  if (isExcluded) return `${EXCLUDED_SIGN}${value}`;
  return /^[!=]/.test(value) ? `=${value}` : value;
}

const RANGE_SEPARATOR = "..";

/** `2..8`, `2..`, `..8`, or a single value for both ends. */
function parseRange<T extends string | number>(
  text: string,
  parse: (end: string) => T | undefined,
): Range<T> | null {
  const [from, to = from, ...rest] = text
    .split(RANGE_SEPARATOR)
    .map((end) => end.trim());
  if (rest.length > 0 || (!from && !to)) return null;
  const range = {
    from: from ? parse(from) : null,
    to: to ? parse(to) : null,
  };
  const { from: start, to: end } = range;
  if (start === undefined || end === undefined) return null;
  // Nothing is between them; days are in the order of their text.
  if (start !== null && end !== null && start > end) return null;
  return { from: start, to: end };
}

/** The value of a filter for a range; `null` without any end. */
export function toRangeValue(from: string, to: string): string | null {
  if (!from && !to) return null;
  return from === to ? from : `${from}${RANGE_SEPARATOR}${to}`;
}

const toNumber = (text: string) => {
  const number = Number(text);
  return Number.isFinite(number) ? number : undefined;
};

const toDay = (text: string) => {
  const day = parseDateText(text);
  // Only the form that the address has, not all that a user can type.
  return day.ok && day.value === text ? text : undefined;
};

/**
 * What the value of a filter asks for, without the sign of `splitExcluded`;
 * `null` if it makes no sense.
 */
export function parseFilterValue(
  { form, choices, isMultiple, propertyType }: FilterField,
  value: string,
): FilterCondition | null {
  switch (form) {
    case "choice": {
      const values = isMultiple
        ? [...new Set(value.split(",").filter(Boolean))]
        : [value];
      // Of a property, all are known. The list of tags or persons can lack one.
      const isKnown = values.every((v) => choices?.some((c) => c.value === v));
      if (values.length === 0 || (propertyType && !isKnown)) return null;
      return { form, values };
    }
    case "numbers": {
      const range = parseRange(value, toNumber);
      return range && { form, range };
    }
    case "days": {
      const range = parseRange(value, toDay);
      return range && { form, range };
    }
    case "text": {
      const text = value.trim().slice(0, MAX_SEARCH_LENGTH);
      return text ? { form, text } : null;
    }
  }
}

/** Splits the filters of a search into those that fit the fields, and others. */
export function resolveFilters(
  fields: readonly FilterField[],
  filters: readonly SearchFilter[],
): { active: ActiveFilter[]; problems: string[] } {
  const active: ActiveFilter[] = [];
  const problems: string[] = [];
  for (const { id, value } of filters) {
    const field = fields.find((f) => f.id === id);
    const { isExcluded, value: ownValue } = splitExcluded(value);
    const condition = field && parseFilterValue(field, ownValue);
    if (condition && isExcluded && !field.canExclude)
      problems.push(`${field.label} cannot be excluded.`);
    else if (condition) active.push({ field, condition, isExcluded });
    else if (field) problems.push(`${field.label} cannot be “${value}”.`);
    else
      problems.push(
        `There is no filter ${id.slice(relationPrefix(id).length).replace(PROPERTY_PREFIX, "")} for these results.`,
      );
  }
  return { active, problems };
}

/**
 * The types a search is limited to; they decide which properties there are.
 *
 * @param prefix For the types of related entities, e.g. `parent.`
 */
export function chosenTypes(
  { filters }: Pick<SearchQuery, "filters">,
  prefix = "",
): string[] {
  const filter = filters.find(({ id }) => id === `${prefix}type`);
  const { isExcluded, value } = splitExcluded(filter?.value ?? "");
  return isExcluded ? [] : value.split(",").filter(Boolean);
}

/** The search without the filters that do not fit, and what is wrong with them. */
export function resolveSearch(query: SearchQuery, options: SearchOptions) {
  const { active, problems } = resolveFilters(
    getFilterFields(query.kind, options),
    query.filters,
  );
  const filters = query.filters.filter(({ id }) =>
    active.some(({ field }) => field.id === id),
  );
  return { query: { ...query, filters }, active, problems };
}

/** Days as instants in UTC (`2026-02-12T23:00:00+00:00`), to the last second. */
export function toInstants(
  { from, to }: Range<string>,
  timeZone: string,
): Range<string> {
  const instant = (day: string | null, time: string) => {
    if (day === null) return null;
    const parsed = parseTimestampText(`${day} ${time}`, timeZone);
    return parsed.ok ? parsed.value : null;
  };
  return { from: instant(from, "00:00:00"), to: instant(to, "23:59:59") };
}

/** The value of a filter as one line of text. */
export function formatFilterValue(
  field: FilterField,
  value: string,
  formatDay: (day: string) => string,
  formatNumber: (number: number) => string,
): string {
  const { isExcluded, value: ownValue } = splitExcluded(value);
  if (isExcluded)
    return `not ${formatFilterValue(field, joinExcluded(false, ownValue), formatDay, formatNumber)}`;
  const condition = parseFilterValue(field, ownValue);
  if (!condition) return value;
  switch (condition.form) {
    case "choice": {
      const labels = condition.values.map(
        (v) => field.choices?.find((c) => c.value === v)?.label ?? v,
      );
      return labels.length > 2
        ? `${labels[0]} or ${labels.length - 1} others`
        : labels.join(" or ");
    }
    case "numbers":
      return formatRange(condition.range, formatNumber, "at least", "at most");
    case "days":
      return formatRange(condition.range, formatDay, "from", "until");
    case "text":
      return `“${condition.text}”`;
  }
}

function formatRange<T>(
  { from, to }: Range<T>,
  format: (end: T) => string,
  atLeast: string,
  atMost: string,
): string {
  if (from === null) return `${atMost} ${format(to as T)}`;
  if (to === null) return `${atLeast} ${format(from)}`;
  return from === to ? format(from) : `${format(from)} – ${format(to)}`;
}
