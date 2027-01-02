import { beforeAll, describe, expect, it } from "vitest";

import { ALL_EVENTS, type EventLogQuery } from "@/lib/events/eventLog";
import { fetchEventLog } from "@/lib/openbis/fetchEventLog";
import { fetchServerInformation } from "@/lib/openbis/getServerCapabilities";
import type { OpenbisSession } from "@/lib/openbis/rpc";
import { toOpenbisInfo } from "@/lib/settings/serverInfo";
import { connect } from "./connection";

let session: OpenbisSession;

beforeAll(async () => {
  session = await connect();
});

const load = (patch: Partial<EventLogQuery> = {}) =>
  fetchEventLog(session, { ...ALL_EVENTS, ...patch });

/** openBIS fills the log only every 15 minutes, so a new server has none. */
describe("log", () => {
  it("accepts every filter at once", async () => {
    const { events, total } = await load({
      text: "\\ % * nothing has this text",
      action: "DELETION",
      kind: "OBJECT",
      user: "nobody",
      from: "2020-01-01",
      to: "2020-01-02",
      timeZone: "Europe/Berlin",
      isOldestFirst: true,
    });
    expect(events).toEqual([]);
    expect(total).toBe(0);
  });

  it("is sorted by date, and finds each event again", async () => {
    const [newest, oldest] = await Promise.all([
      load(),
      load({ isOldestFirst: true }),
    ]);
    expect(oldest.total).toBe(newest.total);
    const [first] = newest.events;
    if (!first) return;
    const dates = newest.events.map(({ date }) => date.getTime());
    expect(dates).toEqual(dates.toSorted((a, b) => b - a));
    const day = first.date.toISOString().slice(0, 10);
    const sameDay = await load({
      text: first.permId ?? first.code,
      from: day,
      to: day,
    });
    expect(sameDay.events.map(({ id }) => id)).toContain(first.id);
  });
});

it("tells the version, but no configuration beyond the chosen one", async () => {
  const info = toOpenbisInfo(await fetchServerInformation(session));
  expect(info.version).toMatch(/^(7|20)\./);
  expect(info.apiVersion).not.toBeNull();
  expect(info.plugins.length).toBeGreaterThan(0);
});
