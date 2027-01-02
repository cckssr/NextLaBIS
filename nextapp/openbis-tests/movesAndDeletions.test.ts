import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { getPlaceOf, type PlaceRef } from "@/lib/entities/movePlace";
import type {
  OpenbisEntityKind,
  OpenbisPermId,
} from "@/lib/model/OpenBISModel";
import { fetchCollectionOverview } from "@/lib/openbis/fetchCollectionOverview";
import { fetchDatasetOverview } from "@/lib/openbis/fetchDatasetOverview";
import { fetchMovePlaces, hasMoveRight } from "@/lib/openbis/fetchMovePlaces";
import { fetchObjectOverview } from "@/lib/openbis/fetchObjectOverview";
import { fetchProjectOverview } from "@/lib/openbis/fetchProjectOverview";
import { fetchRights } from "@/lib/openbis/fetchRights";
import { callOpenbis, type OpenbisSession } from "@/lib/openbis/rpc";
import { toSaveFailure } from "@/lib/openbis/saveFailure";
import {
  sendDeletion,
  sendFinalDeletion,
  sendRestore,
} from "@/lib/openbis/sendDeletion";
import { fetchTrash } from "@/lib/openbis/fetchTrash";
import { sendMove } from "@/lib/openbis/sendMove";
import { categoryOf, connect } from "./connection";
import {
  createSimple,
  createTestSpace,
  mayWrite,
  type TestSpace,
} from "./testSpace";

// These tests write, only in spaces of their own that they delete again.
if (!mayWrite)
  console.log("Moving and deleting is not tested: OPENBIS_TEST_WRITE is not 1");

const REASON = "Test of NextLaBIS";

let session: OpenbisSession;
let from: TestSpace;
let to: TestSpace;

beforeAll(async () => {
  if (!mayWrite) return;
  session = await connect();
  from = await createTestSpace(session, "FROM");
  to = await createTestSpace(session, "TO");
});

afterAll(async () => {
  if (!session) return;
  await from?.remove();
  await to?.remove();
  await callOpenbis(session, "logout");
});

const place = (kind: PlaceRef["kind"], permId: string): PlaceRef => ({
  kind,
  permId: permId as OpenbisPermId,
});

/** A collection with an object that has a dataset, all in `from`. */
async function createCollection(name: string) {
  const collection = await createSimple(session, from.code, {
    kind: "COLLECTION",
    code: name,
  });
  const object = await createSimple(session, from.code, {
    kind: "OBJECT",
    code: `${name}_OBJECT`,
    collection: `/${from.code}/PROJECT/${name}`,
  });
  const dataset = await createSimple(session, from.code, {
    kind: "DATASET",
    code: `${name}_DATASET`,
    object: `/${from.code}/PROJECT/${name}_OBJECT`,
  });
  return { collection, object, dataset };
}

const loadObject = async (permId: string) =>
  (await fetchObjectOverview(session, permId))?.object;

/** What the user reads. */
const reasonOf = (call: Promise<unknown>) =>
  call.then(
    () => "no error",
    (error) => toSaveFailure(error, {}).formError,
  );

describe.runIf(mayWrite)("moving", () => {
  it("offers the projects and collections of both spaces", async () => {
    const ids = await createCollection("OFFERED");
    const places = await fetchMovePlaces(session, "OBJECT");
    const offered = places.map(({ kind, permId }) => `${kind} ${permId}`);
    expect(offered).toEqual(
      expect.arrayContaining([
        `PROJECT ${from.projectId}`,
        `PROJECT ${to.projectId}`,
        `COLLECTION ${ids.collection}`,
      ]),
    );
    expect(
      (await fetchMovePlaces(session, "PROJECT")).map(({ code }) => code),
    ).toEqual(expect.arrayContaining([from.code, to.code]));
  });

  it("moves an object with its dataset, out of a collection and back", async () => {
    const ids = await createCollection("OUT");
    const project = place("PROJECT", to.projectId);
    await sendMove(session, "OBJECT", ids.object, project);
    expect(await loadObject(ids.object)).toMatchObject({
      collection: null,
      project: { permId: to.projectId },
      space: { code: to.code },
      identifier: `/${to.code}/PROJECT/OUT_OBJECT`,
    });
    const moved = await fetchDatasetOverview(session, ids.dataset);
    expect(moved?.dataset.object?.identifier).toBe(
      `/${to.code}/PROJECT/OUT_OBJECT`,
    );
    expect(moved?.dataset.collection).toBeNull();

    const collection = place("COLLECTION", ids.collection);
    await sendMove(session, "OBJECT", ids.object, collection);
    expect(await loadObject(ids.object)).toMatchObject({
      collection: { permId: ids.collection },
      project: { permId: from.projectId },
      space: { code: from.code },
    });
  });

  it("moves a collection with its objects", async () => {
    const ids = await createCollection("WHOLE");
    const project = place("PROJECT", to.projectId);
    await sendMove(session, "COLLECTION", ids.collection, project);
    const overview = await fetchCollectionOverview(session, ids.collection);
    expect(getPlaceOf(overview!.collection)?.permId).toBe(to.projectId);
    expect((await loadObject(ids.object))?.space?.code).toBe(to.code);
  });

  it("says that a code is taken", async () => {
    // Every test space has a project with this code.
    expect(
      await reasonOf(
        sendMove(session, "PROJECT", from.projectId, place("SPACE", to.code)),
      ),
    ).toBe("The code is taken there already.");

    const { object } = await createCollection("TAKEN");
    await createSimple(session, to.code, {
      kind: "OBJECT",
      code: "TAKEN_OBJECT",
    });
    expect(
      await reasonOf(
        sendMove(session, "OBJECT", object, place("PROJECT", to.projectId)),
      ),
    ).toBe("The code TAKEN_OBJECT is taken there already.");
  });

  it("does not find a place that does not exist", async () => {
    const { object } = await createCollection("LOST");
    const nowhere = place("PROJECT", "NO-SUCH-PROJECT");
    expect(await categoryOf(sendMove(session, "OBJECT", object, nowhere))).toBe(
      "notFound",
    );
  });
});

describe.runIf(mayWrite)("deleting", () => {
  it("knows that an administrator may", async () => {
    const ids = await createCollection("RIGHTS");
    const kinds: [OpenbisEntityKind, string][] = [
      ["SPACE", from.code],
      ["PROJECT", from.projectId],
      ["COLLECTION", ids.collection],
      ["OBJECT", ids.object],
      ["DATASET", ids.dataset],
    ];
    for (const [kind, permId] of kinds) {
      const rights = (await fetchRights(session, kind, [permId]))(permId);
      expect([...rights], kind).toEqual(
        expect.arrayContaining(["UPDATE", "DELETE"]),
      );
      expect(await hasMoveRight(session, rights)).toBe(true);
    }
  });

  it("moves a collection with its content to the trash, and back", async () => {
    const ids = await createCollection("TRASH");
    const deletion = await sendDeletion(
      session,
      "COLLECTION",
      ids.collection,
      REASON,
    );
    expect(deletion).not.toBeNull();
    expect(await fetchCollectionOverview(session, ids.collection)).toBeNull();
    expect(await fetchObjectOverview(session, ids.object)).toBeNull();
    expect(await fetchDatasetOverview(session, ids.dataset)).toBeNull();

    await sendRestore(session, deletion!);
    expect((await loadObject(ids.object))?.collection?.permId).toBe(
      ids.collection,
    );
    expect(await fetchDatasetOverview(session, ids.dataset)).not.toBeNull();
    // The deletion is gone now.
    expect(await categoryOf(sendRestore(session, deletion!))).toBe("notFound");
  });

  it.each(["OBJECT", "DATASET"] as const)(
    "moves to the trash, and back: %s",
    async (kind) => {
      const ids = await createCollection(`ONE_${kind}`);
      const id = kind === "OBJECT" ? ids.object : ids.dataset;
      const load = () =>
        kind === "OBJECT"
          ? fetchObjectOverview(session, id)
          : fetchDatasetOverview(session, id);
      const deletion = await sendDeletion(session, kind, id, REASON);
      expect(await load()).toBeNull();
      await sendRestore(session, deletion!);
      expect(await load()).not.toBeNull();
    },
  );

  it("deletes a project only when it is empty, and for good", async () => {
    const space = await createTestSpace(session, "EMPTY");
    const object = await createSimple(session, space.code, {
      kind: "OBJECT",
      code: "OBJECT",
    });
    const deleteProject = () =>
      sendDeletion(session, "PROJECT", space.projectId, REASON);
    expect(await reasonOf(deleteProject())).toMatch(/^It is not empty/);
    // The trash counts as well.
    const deletion = await sendDeletion(session, "OBJECT", object, REASON);
    expect(await reasonOf(deleteProject())).toMatch(/^It is not empty/);
    expect(
      await reasonOf(sendDeletion(session, "SPACE", space.code, REASON)),
    ).toMatch(/^It is not empty/);

    await sendRestore(session, deletion!);
    await sendMove(session, "OBJECT", object, place("PROJECT", to.projectId));
    expect(await deleteProject()).toBeNull();
    expect(await fetchProjectOverview(session, space.projectId)).toBeNull();
    expect(await sendDeletion(session, "SPACE", space.code, REASON)).toBeNull();
  });
});

describe.runIf(mayWrite)("the trash", () => {
  const remove = async (kind: OpenbisEntityKind, permId: string) =>
    (await sendDeletion(session, kind, permId, REASON))!;
  const findEntry = async (id: string) =>
    (await fetchTrash(session)).find((entry) => entry.id === id);

  it("lists what was deleted, and counts what went along", async () => {
    const { collection, dataset } = await createCollection("LISTED");
    const id = await remove("COLLECTION", collection);
    expect(await findEntry(id)).toMatchObject({
      reason: REASON,
      deleted: [
        {
          kind: "COLLECTION",
          permId: collection,
          identifier: `/${from.code}/PROJECT/LISTED`,
          typeCode: "UNKNOWN",
        },
      ],
      contents: { COLLECTION: 0, OBJECT: 1, DATASET: 1 },
      canDeleteForGood: true,
    });
    await sendRestore(session, id);
    expect(await findEntry(id)).toBeUndefined();

    const alone = await remove("DATASET", dataset);
    expect((await findEntry(alone))?.deleted[0]).toMatchObject({
      kind: "DATASET",
      identifier: dataset,
    });
    await sendRestore(session, alone);
  });

  it("restores an object only together with its collection", async () => {
    const ids = await createCollection("NESTED");
    const object = await remove("OBJECT", ids.object);
    const collection = await remove("COLLECTION", ids.collection);
    expect(await reasonOf(sendRestore(session, object))).toMatch(
      /Restore both together/,
    );
    await sendRestore(session, object, collection);
    expect((await loadObject(ids.object))?.collection?.permId).toBe(
      ids.collection,
    );
  });

  it("names what has to be deleted for good first", async () => {
    const ids = await createCollection("FINAL");
    const dataset = await remove("DATASET", ids.dataset);
    const object = await remove("OBJECT", ids.object);
    const collection = await remove("COLLECTION", ids.collection);
    expect(await sendFinalDeletion(session, [object])).toEqual([dataset]);
    expect(await reasonOf(sendFinalDeletion(session, [collection]))).toMatch(
      /are in the trash as well/,
    );
    expect(await findEntry(object)).toBeDefined();

    const all = [collection, object, dataset];
    expect(await sendFinalDeletion(session, all)).toEqual([]);
    expect(await findEntry(collection)).toBeUndefined();
    expect(await categoryOf(sendRestore(session, object))).toBe("notFound");
  });
});
