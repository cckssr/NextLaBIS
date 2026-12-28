import { afterEach, expect, it, vi } from "vitest";

import { sendFreeze } from "./sendFreeze";
import { sendTagPatch } from "./sendTagPatch";

const session = { baseUrl: "https://openbis.test", token: "token" };

/** Method and parameters of the last request, without the session. */
function recordRequest(result: unknown = null) {
  const fetchMock = vi.fn(
    async (...request: [url: string, init: { body: string }]) =>
      request && Response.json({ result }),
  );
  vi.stubGlobal("fetch", fetchMock);
  return () => {
    const { method, params } = JSON.parse(fetchMock.mock.lastCall![1].body);
    return { method, updates: params[1] };
  };
}

afterEach(() => vi.unstubAllGlobals());

it("always freezes the entity itself, besides the flags", async () => {
  const request = recordRequest();
  await sendFreeze(session, "COLLECTION", "1-1", ["frozenForObjects"]);
  const { method, updates } = request();
  expect(method).toBe("updateExperiments");
  expect(updates).toHaveLength(1);
  expect(updates[0]).toMatchObject({ freeze: true, freezeForSamples: true });
  expect(updates[0]).not.toHaveProperty("freezeForDataSets");
});

it("creates a tag, or changes the one the user has", async () => {
  // The answer to the search for the tags of the user.
  const request = recordRequest({ objects: [{ code: "Known" }] });
  await sendTagPatch(session, "OBJECT", "1-1", {
    add: ["new", "known"],
    remove: ["gone"],
  });
  const { method, updates: operations } = request();
  expect(method).toBe("executeOperations");
  expect(operations).toMatchObject([
    { creations: [{ code: "new", sampleIds: [{ permId: "1-1" }] }] },
    {
      updates: [
        {
          tagId: { code: "known" },
          sampleIds: {
            actions: [
              {
                "@type": "as.dto.common.update.ListUpdateActionAdd",
                items: [{ permId: "1-1" }],
              },
            ],
          },
        },
      ],
    },
  ]);
  // Nobody has the tag "gone", so there is nothing to remove.
  expect(operations[1].updates).toHaveLength(1);
});

it("sends nothing without a change", async () => {
  const fetchMock = vi.fn();
  vi.stubGlobal("fetch", fetchMock);
  await sendTagPatch(session, "OBJECT", "1-1", { add: [], remove: [] });
  expect(fetchMock).not.toHaveBeenCalled();
});
