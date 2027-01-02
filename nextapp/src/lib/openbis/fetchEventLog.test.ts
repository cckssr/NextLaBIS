import { afterEach, expect, it, vi } from "vitest";

import { ALL_EVENTS, type EventLogQuery } from "@/lib/events/eventLog";
import { fetchEventLog } from "./fetchEventLog";

const session = { baseUrl: "https://openbis.test", token: "token" };

afterEach(() => vi.unstubAllGlobals());

/** An entry as openBIS sends it, without what most kinds do not have. */
const entry = (fields: Record<string, unknown>) => ({
  id: { techId: 1 },
  eventType: "DELETION",
  entitySpace: null,
  entityProject: null,
  entityRegistrator: null,
  entityRegistrationDate: null,
  description: null,
  reason: null,
  content: null,
  registrator: null,
  registrationDate: 0,
  ...fields,
});

async function load(objects: unknown[], query: Partial<EventLogQuery> = {}) {
  const send = vi.fn<
    (url: string, init: { body: string }) => Promise<Response>
  >(async () =>
    Response.json({ result: { objects, totalCount: objects.length } }),
  );
  vi.stubGlobal("fetch", send);
  const { events } = await fetchEventLog(session, { ...ALL_EVENTS, ...query });
  return { events, sent: send.mock.calls[0][1].body };
}

it("reads code, values, and links of a deleted object from its content", async () => {
  const attribute = (key: string, value: string) => ({
    type: "ATTRIBUTE",
    key,
    value,
  });
  const { events } = await load([
    entry({
      entityType: "SAMPLE",
      identifier: "2026-1",
      description: "2026-1",
      entitySpace: "LAB",
      entityProject: "/LAB/P",
      content: JSON.stringify([
        attribute("CODE", "EXP1"),
        attribute("ENTITY_TYPE", "UNKNOWN"),
        { type: "PROPERTY", key: "NAME", value: "Old", validUntil: "2026" },
        { type: "PROPERTY", key: "NAME", value: "New" },
        { type: "PROPERTY", key: "NOTES", value: "x".repeat(5000) },
        { type: "RELATIONSHIP", key: "CHILD", value: "2026-0" },
        { type: "RELATIONSHIP", key: "OWNED", value: "2026-9" },
      ]),
    }),
  ]);
  expect(events[0]).toMatchObject({
    kindLabel: "Object",
    code: "EXP1",
    permId: "2026-1",
    place: "/LAB/P",
    typeCode: undefined,
  });
  expect(events[0].details.map(({ label }) => label)).toEqual([
    "NAME",
    "NOTES",
    "Parent",
  ]);
  expect(events[0].details[0].value).toBe("New");
  expect(events[0].details[1].value).toHaveLength(2001);
});

it("tells where a project, a space, and something frozen was", async () => {
  const { events } = await load([
    entry({
      entityType: "PROJECT",
      identifier: "2026-2",
      description: "/LAB/P",
      entitySpace: "LAB",
      entityProject: "/LAB/P",
    }),
    entry({ entityType: "SPACE", identifier: "LAB", entitySpace: "LAB" }),
    entry({
      eventType: "FREEZING",
      entityType: "SAMPLE",
      identifier: "/LAB/P/EXP1",
      reason: '["freeze", "freezeForChildren"]',
    }),
  ]);
  expect(
    events.map(({ code, place, permId }) => [code, place, permId]),
  ).toEqual([
    ["P", "/LAB", "2026-2"],
    ["LAB", "", undefined],
    ["EXP1", "/LAB/P", undefined],
  ]);
  expect(events[2].frozenParts).toEqual(["children"]);
  expect(events[2].reason).toBeUndefined();
});

it("shows an event whose content it cannot read", async () => {
  const { events } = await load([
    entry({ entityType: "METAPROJECT", identifier: "TAG", content: "{broken" }),
  ]);
  expect(events[0]).toMatchObject({
    kindLabel: "METAPROJECT",
    code: "TAG",
    details: [],
  });
});

it("sends the filters with the days of the time zone", async () => {
  const { sent } = await load([], {
    kind: "OBJECT",
    from: "2026-01-02",
    to: "2026-01-02",
    timeZone: "Europe/Berlin",
  });
  expect(sent).toContain('"SAMPLE"');
  expect(sent).toContain(String(Date.parse("2026-01-01T23:00:00Z")));
  expect(sent).toContain(String(Date.parse("2026-01-02T22:59:59.999Z")));
});
