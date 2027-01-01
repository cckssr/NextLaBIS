/** The filters of a history, as they are in the address of its page. */
import { entityHref } from "@/lib/utils/entityHref";
import { firstParam } from "@/lib/utils/firstParam";
import type { HistoryCategory, HistoryKind, HistoryView } from "./model";

export const HISTORY_CATEGORIES: readonly HistoryCategory[] = [
  "properties",
  "relations",
  "moves",
  "contents",
  "datasets",
  "comments",
];

/** Items shown at first, and added with each "Show older". */
export const HISTORY_STEP = 50;
/** An address cannot ask for more. */
const MAX_LIMIT = 1000;

export const DEFAULT_HISTORY_VIEW: HistoryView = {
  hidden: [],
  field: null,
  personId: null,
  limit: HISTORY_STEP,
};

type SearchParams = Record<string, string | string[] | undefined>;

export function parseHistoryView(params: SearchParams): HistoryView {
  const hidden = firstParam(params.hide)?.split(",") ?? [];
  const limit = Number(firstParam(params.show));
  return {
    hidden: HISTORY_CATEGORIES.filter((category) => hidden.includes(category)),
    field: firstParam(params.field) || null,
    personId: firstParam(params.by) || null,
    limit:
      Number.isInteger(limit) && limit > HISTORY_STEP
        ? Math.min(limit, MAX_LIMIT)
        : HISTORY_STEP,
  };
}

/** The part of the address behind the path: "" without filters. */
export function toHistoryQuery(view: HistoryView): string {
  const params = new URLSearchParams();
  if (view.hidden.length > 0) params.set("hide", view.hidden.join(","));
  if (view.field) params.set("field", view.field);
  if (view.personId) params.set("by", view.personId);
  if (view.limit > HISTORY_STEP) params.set("show", String(view.limit));
  const query = params.toString();
  return query && `?${query}`;
}

/** The page of a history, matching `src/app/(app)/(entities)/<kind>/[id]/history`. */
export const historyHref = (
  kind: HistoryKind,
  permId: string,
  view: HistoryView = DEFAULT_HISTORY_VIEW,
) => `${entityHref(kind, permId)}/history${toHistoryQuery(view)}`;

/** The page of the state at a time, in milliseconds. */
export const stateHref = (kind: HistoryKind, permId: string, time: number) =>
  `${entityHref(kind, permId)}/history/${time}`;

/** Reads the time in the address of a state; `null` if it is none. */
export const parseStateTime = (text: string | undefined): number | null =>
  text && /^\d{1,15}$/.test(text) ? Number(text) : null;

/** Earlier values of properties, for the form of the entity. */
export interface PastValuesRef {
  codes: readonly string[];
  /** When the properties had the values, in milliseconds. */
  time: number;
}

/** The page of an entity with earlier values as unsaved changes. */
export const pastValuesHref = (
  kind: HistoryKind,
  permId: string,
  { codes, time }: PastValuesRef,
) =>
  `${entityHref(kind, permId)}?${new URLSearchParams([
    ...codes.map((code) => ["use", code]),
    ["at", String(time)],
  ])}`;

/** Reads the address made by `pastValuesHref`. */
export function parsePastValues(params: SearchParams): PastValuesRef | null {
  const codes = [params.use ?? []].flat().filter(Boolean);
  const time = parseStateTime(firstParam(params.at));
  return codes.length > 0 && time !== null ? { codes, time } : null;
}

/** Whether the view leaves out changes, besides older ones. */
export const isFiltered = ({ hidden, field, personId }: HistoryView) =>
  hidden.length > 0 || field !== null || personId !== null;
