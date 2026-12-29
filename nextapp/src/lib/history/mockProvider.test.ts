import { afterEach, describe, expect, it } from "vitest";

import { addCommentMock } from "@/lib/comments/mockProvider";
import { moveEntityMock } from "@/lib/entities/movesAndDeletionsMock";
import {
  changedCommentLogs,
  changedParents,
  changedPlaces,
  parentLog,
  placeLog,
} from "@/lib/mocks/createdEntities";
import { permId } from "@/lib/mocks/entityBuilders";
import { saveObjectMock } from "@/lib/objects/linkProvider";
import { buildHistory } from "./buildHistory";
import { DEFAULT_HISTORY_VIEW } from "./historyView";
import { getHistoryMock } from "./mockProvider";
import type { HistoryKind } from "./model";

const OBJECT = "20240115093015001-5001";
const SIBLING = "20240115093045002-5002";
const PARENT = "20260110101500017-7017";
const COLLECTION = "20240115093000123-4501";
const OTHER_COLLECTION = permId("20240202145500456-4502");
const PROJECT = "20240110090000001-6001";
const DATASET = "20240117143000002-6002";

function read(kind: HistoryKind, permId: string) {
  const stored = getHistoryMock(kind, permId);
  if (!stored) throw new Error(`No mock ${permId}`);
  return buildHistory(stored, DEFAULT_HISTORY_VIEW);
}

afterEach(() => {
  changedCommentLogs.clear();
  changedParents.clear();
  changedPlaces.clear();
  parentLog.length = 0;
  placeLog.length = 0;
});

describe("getHistoryMock", () => {
  it("has the past edits of an object", () => {
    const { items, counts } = read("OBJECT", OBJECT);
    expect(items.at(-1)).toMatchObject({
      isRegistration: true,
      person: { userId: "john.doe" },
    });
    expect(counts).toMatchObject({ moves: 1, properties: 6, datasets: 2 });
    expect(items.some(({ saveCount }) => saveCount === 3)).toBe(true);
    // Nobody knows who removed a link.
    expect(items.some(({ person }) => person === null)).toBe(true);
  });

  it("has a history of each kind", () => {
    expect(read("COLLECTION", COLLECTION).counts).toMatchObject({
      comments: 2,
      contents: expect.any(Number),
      properties: 2,
    });
    expect(read("PROJECT", PROJECT).counts).toMatchObject({ moves: 1 });
    expect(read("DATASET", DATASET).items.at(-1)?.changes).toMatchObject([
      { type: "property" },
      { type: "property" },
      { type: "move" },
      { type: "links", relation: "parent" },
    ]);
    expect(getHistoryMock("OBJECT", "none")).toBeNull();
  });

  it("goes on with what the user changes", () => {
    moveEntityMock("OBJECT", OBJECT, {
      kind: "COLLECTION",
      permId: OTHER_COLLECTION,
    });
    expect(read("OBJECT", OBJECT).items[0].changes).toEqual([
      {
        type: "move",
        from: expect.objectContaining({ permId: COLLECTION }),
        to: { kind: "COLLECTION", permId: OTHER_COLLECTION },
      },
    ]);
    expect(read("COLLECTION", COLLECTION).items[0].changes).toMatchObject([
      { relation: "content", removed: { count: 1 } },
    ]);

    addCommentMock("COLLECTION", COLLECTION, "New");
    expect(read("COLLECTION", COLLECTION).items[0].changes).toMatchObject([
      { type: "comments", added: [{ text: "New" }] },
    ]);
  });

  it("knows links from both ends", () => {
    saveObjectMock(OBJECT, { parents: { add: [SIBLING], remove: [PARENT] } });
    expect(read("OBJECT", OBJECT).items[0].changes).toMatchObject([
      {
        relation: "parent",
        added: { entities: [{ permId: SIBLING }] },
        removed: { entities: [{ permId: PARENT }] },
      },
    ]);
    expect(read("OBJECT", SIBLING).items[0].changes).toMatchObject([
      { relation: "child", added: { entities: [{ permId: OBJECT }] } },
    ]);
  });
});
