// Mock data provider for the log of the server
// This will be replaced with real openBIS API calls in Phase 2

import { mockEvents } from "@/lib/mocks/mockEvents";
import { toInstants } from "@/lib/search/searchFilters";
import { EVENT_PAGE_SIZE, type EventLogQuery } from "./eventLog";
import type { EventLogPageData } from "./model";

/** What the server would find; deletions in the app are not added. */
export function getEventLogMock(
  query: EventLogQuery,
): Omit<EventLogPageData, "query"> {
  const { from, to } = toInstants(query, query.timeZone);
  const text = query.text.toLowerCase();
  const found = mockEvents.filter(
    ({ action, kind, code, permId, place, reason, date, user }) =>
      (!query.action || action === query.action) &&
      (!query.kind || kind === query.kind) &&
      (!query.user || user?.userId === query.user) &&
      (!from || date >= new Date(from)) &&
      (!to || date.getTime() <= Date.parse(to) + 999) &&
      [code, permId, place, reason].some((part) =>
        part?.toLowerCase().includes(text),
      ),
  );
  if (query.isOldestFirst) found.reverse();
  const start = (query.page - 1) * EVENT_PAGE_SIZE;
  return {
    events: found.slice(start, start + EVENT_PAGE_SIZE),
    total: found.length,
  };
}
