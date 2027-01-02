import { expect, it } from "vitest";

import {
  ALL_EVENTS,
  eventLogHref,
  parseEventLogQuery,
  type EventLogQuery,
} from "./eventLog";
import { getEventLogMock } from "./mockProvider";

const read = (href: string) =>
  parseEventLogQuery(
    Object.fromEntries(new URL(href, "http://localhost").searchParams),
  );

it("reads back the address it makes", () => {
  const query: EventLogQuery = {
    text: "a & b",
    action: "FREEZING",
    kind: "USER_GROUP",
    user: "john.doe",
    from: "2026-01-01",
    to: "2026-02-28",
    timeZone: "Europe/Berlin",
    isOldestFirst: true,
    page: 3,
  };
  expect(read(eventLogHref(query))).toEqual(query);
  expect(eventLogHref(ALL_EVENTS)).toBe("/settings/log");
});

it("leaves out what makes no sense", () => {
  expect(
    parseEventLogQuery({
      event: "MOVEMENT",
      kind: "SAMPLE",
      from: "2026-02-30",
      to: "yesterday",
      tz: "Nowhere",
      page: "-1",
    }),
  ).toEqual(ALL_EVENTS);
});

it("finds events of the mock data", () => {
  const codes = (patch: Partial<EventLogQuery>) =>
    getEventLogMock({ ...ALL_EVENTS, ...patch }).events.map(({ code }) => code);
  expect(codes({ action: "FREEZING" })).toEqual(["PROJECT_BETA", "EXP3"]);
  expect(codes({ text: "TWICE" })).toEqual(["EXP17"]);
  // 15:30 in UTC is the next day in Auckland.
  const day = { from: "2025-12-20", to: "2025-12-20" };
  expect(codes(day)).toEqual([]);
  expect(codes({ ...day, timeZone: "Pacific/Auckland" })).toEqual(["SANDBOX"]);
});
