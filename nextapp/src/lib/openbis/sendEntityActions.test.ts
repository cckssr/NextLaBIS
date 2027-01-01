import { afterEach, expect, it, vi } from "vitest";

import { permId } from "@/lib/mocks/entityBuilders";
import { sendDeletion, sendFinalDeletion, sendRestore } from "./sendDeletion";
import { sendFreeze } from "./sendFreeze";
import { sendMove } from "./sendMove";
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

it("freezes only the files, not the entity", async () => {
  // The answer to the question for the version.
  const request = recordRequest(7);
  await sendFreeze(session, "OBJECT", "1-1", "FILES");
  const [update] = request().updates;
  expect(update).toMatchObject({ immutableData: true });
  expect(update).not.toHaveProperty("freeze");
});

it("does not ask openBIS 20.10 to freeze only the files", async () => {
  const request = recordRequest(3);
  await expect(
    sendFreeze(session, "OBJECT", "1-1", "FILES"),
  ).rejects.toMatchObject({ category: "validation" });
  expect(request().method).toBe("getMajorVersion");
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

it("moves an object with all levels above it", async () => {
  // The answer to the search for the new collection.
  const request = recordRequest({
    "2-2": {
      "@id": 1,
      permId: { permId: "2-2" },
      code: "COLLECTION",
      project: {
        "@id": 2,
        permId: { permId: "3-3" },
        code: "PROJECT",
        space: { "@id": 3, permId: { permId: "LAB" }, code: "LAB" },
      },
    },
  });
  await sendMove(session, "OBJECT", "1-1", {
    kind: "COLLECTION",
    permId: permId("2-2"),
  });
  const { method, updates } = request();
  expect(method).toBe("updateSamples");
  expect(updates).toMatchObject([
    {
      sampleId: { permId: "1-1" },
      experimentId: { isModified: true, value: { permId: "2-2" } },
      projectId: { isModified: true, value: { permId: "3-3" } },
      spaceId: { isModified: true, value: { permId: "LAB" } },
    },
  ]);
});

it("knows a deletion by its id, also for the undo", async () => {
  const request = recordRequest({ techId: 17 });
  expect(await sendDeletion(session, "OBJECT", "1-1", "Old")).toBe("17");
  expect(request().method).toBe("deleteSamples");
  await sendRestore(session, "17");
  expect(request()).toMatchObject({
    method: "revertDeletions",
    updates: [{ techId: "17" }],
  });
});

it("has no id for a deletion that is final", async () => {
  recordRequest(null);
  expect(await sendDeletion(session, "PROJECT", "1-1", "Old")).toBeNull();
});

/** Answers every request with an error of openBIS. */
const refuseWith = (message: string) =>
  vi.stubGlobal("fetch", async () => Response.json({ error: { message } }));

it("names the deletions that block a final one", async () => {
  refuseWith(
    "Permanent deletion not possible because the following deletion sets have to be deleted first:\n" +
      "Deletion Set 6: (deletion date: 2027-01-01 23:37:06, reason: Deletion Set 9: x, entities: Data Set   D3 (RAW)\n)\n" +
      "Deletion Set 12: (deletion date: 2027-01-01 23:37:07, reason: , entities: Sample   /A/B (X)\n)",
  );
  expect(await sendFinalDeletion(session, ["7"])).toEqual(["6", "12"]);
});

it.each([
  "Exception occurred inside: 'ch.systemsx.cisd.openbis.generic.shared.dto.SamplePE.experimentInternal' (setter)",
  "Exception occurred inside setter of ch.systemsx.cisd.openbis.generic.shared.dto.DataPE.experimentInternal; nested exception",
  "No row with the given identifier exists: [ch.systemsx.cisd.openbis.generic.shared.dto.SamplePE#82]",
])("explains why something cannot be restored alone: %s", async (message) => {
  refuseWith(message);
  await expect(sendRestore(session, "7")).rejects.toMatchObject({
    category: "conflict",
    message: expect.stringContaining("Restore both together"),
  });
});
