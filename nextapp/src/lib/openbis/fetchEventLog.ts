import {
  EVENT_KIND_LABELS,
  EVENT_PAGE_SIZE,
  type EventKind,
  type EventLogQuery,
} from "@/lib/events/eventLog";
import type {
  EventDetail,
  EventLogPageData,
  LoggedEvent,
} from "@/lib/events/model";
import { toInstants } from "@/lib/search/searchFilters";
import type { EventDto, SearchResultDto } from "./dto";
import { createDtoReader, type DtoReader } from "./dtoReader";
import { PERSON, sortBy } from "./fetchOptions";
import { callOpenbis, dto, type OpenbisSession } from "./rpc";
import {
  events,
  withDate,
  withEventEntityType,
  withEventText,
  withEventType,
  withPerson,
} from "./searchCriteria";
import { toPerson } from "./toModel";

/** The names that the API has for the kinds. */
const ENTITY_TYPES: Record<EventKind, string> = {
  SPACE: "SPACE",
  PROJECT: "PROJECT",
  COLLECTION: "EXPERIMENT",
  OBJECT: "SAMPLE",
  DATASET: "DATA_SET",
  ATTACHMENT: "ATTACHMENT",
  PROPERTY_TYPE: "PROPERTY_TYPE",
  VOCABULARY: "VOCABULARY",
  USER_GROUP: "AUTHORIZATION_GROUP",
};

const KINDS = new Map(
  Object.entries(ENTITY_TYPES).map(([kind, type]) => [type, kind as EventKind]),
);

/** What a freeze can include besides the entity itself. */
const FROZEN_PARTS: Record<string, string> = {
  freezeForProjects: "projects",
  freezeForExperiments: "collections",
  freezeForSamples: "objects",
  freezeForDataSets: "datasets",
  freezeForParents: "parents",
  freezeForChildren: "children",
  freezeForComponents: "components",
  freezeForContainers: "containers",
  freezeData: "files",
};

/** Of the thing that is linked, seen from what was deleted. */
const LINK_LABELS: Record<string, string> = {
  PARENT: "Child",
  CHILD: "Parent",
  CONTAINER: "Component",
  CONTAINED: "Container",
};

/** Long values would be sent for every event on the page. */
const MAX_VALUE_LENGTH = 2000;

interface ContentEntry {
  type: string;
  key: string;
  value: string;
  /** Missing for what was there until the end. */
  validUntil?: string;
}

const isContentEntry = (entry: unknown): entry is ContentEntry =>
  typeof entry === "object" &&
  entry !== null &&
  "type" in entry &&
  "key" in entry &&
  "value" in entry &&
  typeof entry.value === "string";

function parseList(json: string | null): unknown[] {
  try {
    const list: unknown = JSON.parse(json ?? "");
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

const shorten = (value: string) =>
  value.length > MAX_VALUE_LENGTH
    ? `${value.slice(0, MAX_VALUE_LENGTH)}…`
    : value;

/** `/SPACE/PROJECT/CODE` as the code and where it is. */
function splitPath(path: string) {
  const end = path.lastIndexOf("/");
  return { code: path.slice(end + 1), place: path.slice(0, end) };
}

/** What the log tells about code and place differs for each kind and action. */
function toPosition(event: EventDto, codeInContent: string | undefined) {
  const { identifier, description, entitySpace, entityProject } = event;
  if (identifier.startsWith("/")) return splitPath(identifier);
  if (event.entityType === "PROJECT" && description?.startsWith("/"))
    return { ...splitPath(description), permId: identifier };
  const code = codeInContent ?? identifier;
  return {
    code,
    permId: code === identifier ? undefined : identifier,
    place:
      entityProject ??
      (entitySpace && event.entityType !== "SPACE" ? `/${entitySpace}` : ""),
  };
}

function toEvent(reader: DtoReader, event: EventDto): LoggedEvent {
  const content = parseList(event.content).filter(isContentEntry);
  const attribute = (key: string) =>
    content.find((entry) => entry.type === "ATTRIBUTE" && entry.key === key)
      ?.value;
  const last = content.filter(({ validUntil }) => !validUntil);
  const details: EventDetail[] = [
    ...last
      .filter(({ type }) => type === "PROPERTY")
      .map(({ key, value }) => ({ label: key, value: shorten(value) })),
    ...last.flatMap(({ type, key, value }) =>
      type === "RELATIONSHIP" && LINK_LABELS[key]
        ? { label: LINK_LABELS[key], value }
        : [],
    ),
  ];
  const typeCode = attribute("ENTITY_TYPE");
  const kind = KINDS.get(event.entityType);
  const isFreeze = event.eventType === "FREEZING";
  return {
    id: String(reader.read(event.id).techId),
    action: event.eventType,
    kindLabel: kind ? EVENT_KIND_LABELS[kind] : event.entityType,
    ...toPosition(event, attribute("CODE")),
    // openBIS no longer knows the type if it is deleted, too.
    typeCode: typeCode === "UNKNOWN" ? undefined : typeCode,
    reason: isFreeze ? undefined : (event.reason ?? undefined),
    frozenParts: isFreeze
      ? parseList(event.reason).flatMap((flag) =>
          typeof flag === "string" ? (FROZEN_PARTS[flag] ?? []) : [],
        )
      : undefined,
    date: new Date(event.registrationDate),
    user: toPerson(reader, event.registrator),
    creator: event.entityRegistrator ?? undefined,
    creationDate:
      event.entityRegistrationDate === null
        ? undefined
        : new Date(event.entityRegistrationDate),
    details,
  };
}

/** Loads a page of the log; fails for other users than administrators. */
export async function fetchEventLog(
  session: OpenbisSession,
  query: EventLogQuery,
): Promise<Omit<EventLogPageData, "query">> {
  const { text, action, kind, user, page } = query;
  const { from, to } = toInstants(query, query.timeZone);
  const result = await callOpenbis<SearchResultDto<EventDto>>(
    session,
    "searchEvents",
    [
      events([
        ...(text ? [withEventText(text)] : []),
        ...(action ? [withEventType(action)] : []),
        ...(kind ? [withEventEntityType(ENTITY_TYPES[kind])] : []),
        ...(user ? [withPerson("Registrator", user)] : []),
        ...(from ? [withDate(true, "from", new Date(from))] : []),
        // Dates of openBIS have milliseconds, so the end of the day has, too.
        ...(to ? [withDate(true, "to", new Date(Date.parse(to) + 999))] : []),
      ]),
      dto("event.fetchoptions.EventFetchOptions", {
        from: (page - 1) * EVENT_PAGE_SIZE,
        count: EVENT_PAGE_SIZE,
        registrator: PERSON,
        sort: sortBy(
          "event",
          { field: "REGISTRATION_DATE", descending: !query.isOldestFirst },
          // Keeps events of the same time in one order on all pages.
          { field: "ID", descending: !query.isOldestFirst },
        ),
      }),
    ],
  );
  const reader = createDtoReader(result);
  return {
    events: result.objects.map((ref) => toEvent(reader, reader.read(ref))),
    total: result.totalCount,
  };
}
