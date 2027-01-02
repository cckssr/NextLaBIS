/** What the log shows, as it is in its address. */
import { firstParam } from "@/lib/utils/firstParam";
import type { EventAction } from "./model";

/** The log, matching `src/app/(app)/(misc)/settings/log`. */
export const EVENT_LOG_HREF = "/settings/log";

/** Events on one page. */
export const EVENT_PAGE_SIZE = 50;

const MAX_PAGE = 1_000_000;
const MAX_TEXT_LENGTH = 200;

/** The actions to choose from: those that openBIS records. */
export const EVENT_ACTIONS = ["DELETION", "FREEZING"] as const;

export const EVENT_ACTION_LABELS: Record<EventAction, string> = {
  DELETION: "Deleted",
  FREEZING: "Frozen",
  MOVEMENT: "Moved",
};

/** What can be deleted or frozen, in the order of the filter. */
export const EVENT_KIND_LABELS = {
  SPACE: "Space",
  PROJECT: "Project",
  COLLECTION: "Collection",
  OBJECT: "Object",
  DATASET: "Dataset",
  ATTACHMENT: "Attachment",
  PROPERTY_TYPE: "Property type",
  VOCABULARY: "Vocabulary",
  USER_GROUP: "User group",
} as const;

export type EventKind = keyof typeof EVENT_KIND_LABELS;
export const EVENT_KINDS = Object.keys(EVENT_KIND_LABELS) as EventKind[];

export interface EventLogQuery {
  /** As typed: a part of the permId or code, the place, or the reason. */
  text: string;
  /** `null` for all. */
  action: (typeof EVENT_ACTIONS)[number] | null;
  /** `null` for all. */
  kind: EventKind | null;
  /** User ID of who did it, or empty. */
  user: string;
  /** First and last day (`YYYY-MM-DD`). */
  from: string | null;
  to: string | null;
  /** Of the days (IANA name), so that a link has the same results. */
  timeZone: string;
  isOldestFirst: boolean;
  /** From 1. */
  page: number;
}

export const ALL_EVENTS: EventLogQuery = {
  text: "",
  action: null,
  kind: null,
  user: "",
  from: null,
  to: null,
  timeZone: "UTC",
  isOldestFirst: false,
  page: 1,
};

/** Whether the query leaves out any events. */
export const isFiltered = ({
  text,
  action,
  kind,
  user,
  from,
  to,
}: EventLogQuery) => Boolean(text || action || kind || user || from || to);

function parseDay(param: string | undefined): string | null {
  if (!param || !/^\d{4}-\d{2}-\d{2}$/.test(param)) return null;
  const date = new Date(`${param}T00:00:00Z`);
  // The second check finds days such as February 30, which become March 2.
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(param)
    ? param
    : null;
}

function parseTimeZone(name: string | undefined): string {
  try {
    new Intl.DateTimeFormat("en", { timeZone: name });
    return name || ALL_EVENTS.timeZone;
  } catch {
    return ALL_EVENTS.timeZone;
  }
}

/** Reads the address made by `eventLogHref`; what makes no sense is left out. */
export function parseEventLogQuery(
  params: Record<string, string | string[] | undefined>,
): EventLogQuery {
  const get = (name: string) => firstParam(params[name])?.trim();
  const page = Number(get("page"));
  return {
    text: (get("q") ?? "").slice(0, MAX_TEXT_LENGTH),
    action: EVENT_ACTIONS.find((action) => action === get("event")) ?? null,
    kind: EVENT_KINDS.find((kind) => kind === get("kind")) ?? null,
    user: (get("user") ?? "").slice(0, MAX_TEXT_LENGTH),
    from: parseDay(get("from")),
    to: parseDay(get("to")),
    timeZone: parseTimeZone(get("tz")),
    isOldestFirst: get("sort") === "oldest",
    page: Number.isInteger(page) && page > 0 && page <= MAX_PAGE ? page : 1,
  };
}

export function eventLogHref(query: Partial<EventLogQuery>): string {
  const all = { ...ALL_EVENTS, ...query };
  const { text, action, kind, user, from, to, timeZone } = all;
  const entries = {
    q: text.trim(),
    event: action,
    kind,
    user,
    from,
    to,
    tz: (from || to) && timeZone !== ALL_EVENTS.timeZone ? timeZone : null,
    sort: all.isOldestFirst ? "oldest" : null,
    page: all.page > 1 ? String(all.page) : null,
  };
  const params = new URLSearchParams();
  for (const [name, value] of Object.entries(entries))
    if (value) params.set(name, value);
  return [EVENT_LOG_HREF, params.toString()].filter(Boolean).join("?");
}
