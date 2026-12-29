import { afterAll, beforeAll, describe, expect, it } from "vitest";

import {
  canFilesBeFrozen,
  getOpenFlags,
  ONLY_FILES,
} from "@/lib/entities/freezeState";
import type { TaggableKind } from "@/lib/entities/tags";
import type { OpenbisEntityKind } from "@/lib/model/OpenBISModel";
import { fetchCollectionOverview } from "@/lib/openbis/fetchCollectionOverview";
import { fetchDatasetOverview } from "@/lib/openbis/fetchDatasetOverview";
import { fetchObjectOverview } from "@/lib/openbis/fetchObjectOverview";
import { fetchOwnTags } from "@/lib/openbis/fetchOwnTags";
import { fetchProjectOverview } from "@/lib/openbis/fetchProjectOverview";
import { fetchSpaceOverview } from "@/lib/openbis/fetchSpaceOverview";
import { fetchSpaceRoles } from "@/lib/openbis/fetchSpaceRoles";
import { callOpenbis, dto, type OpenbisSession } from "@/lib/openbis/rpc";
import { sendFreeze } from "@/lib/openbis/sendFreeze";
import { sendTagPatch } from "@/lib/openbis/sendTagPatch";
import { categoryOf, connect } from "./connection";
import { createSimple, type TestPlace } from "./testSpace";

/**
 * openBIS can never delete what is frozen, so each run leaves a small space
 * behind. It therefore needs a permission of its own.
 */
const isAllowed = process.env.OPENBIS_TEST_FREEZE === "1";
if (!isAllowed)
  console.log("Freezing is not tested: OPENBIS_TEST_FREEZE is not 1");

const SPACE = `NLB_TEST_FROZEN_${Date.now()}`;
const PROJECT = `/${SPACE}/PROJECT`;
const COLLECTION = `${PROJECT}/COLLECTION`;
const TAG = `nlb-test-${Date.now()}`;

let session: OpenbisSession;
const ids = {} as Record<OpenbisEntityKind, string>;

const create = (kind: TaggableKind, code: string, place?: TestPlace) =>
  createSimple(session, SPACE, { kind, code, ...place });

const load = {
  SPACE: async () => (await fetchSpaceOverview(session, ids.SPACE))!.space,
  PROJECT: async () =>
    (await fetchProjectOverview(session, ids.PROJECT))!.project,
  COLLECTION: async () =>
    (await fetchCollectionOverview(session, ids.COLLECTION))!.collection,
  OBJECT: async () => (await fetchObjectOverview(session, ids.OBJECT))!.object,
  DATASET: async () =>
    (await fetchDatasetOverview(session, ids.DATASET))!.dataset,
};

beforeAll(async () => {
  if (!isAllowed) return;
  session = await connect();
  await callOpenbis(session, "createSpaces", [
    [dto("space.create.SpaceCreation", { code: SPACE })],
  ]);
  ids.SPACE = SPACE;
  const [project] = await callOpenbis<{ permId: string }[]>(
    session,
    "createProjects",
    [
      [
        dto("project.create.ProjectCreation", {
          code: "PROJECT",
          spaceId: dto("space.id.SpacePermId", { permId: SPACE }),
        }),
      ],
    ],
  );
  ids.PROJECT = project.permId;
  ids.COLLECTION = await create("COLLECTION", "COLLECTION");
  ids.OBJECT = await create("OBJECT", "OBJECT", { collection: COLLECTION });
  ids.DATASET = await create("DATASET", "DATASET", {
    object: `${PROJECT}/OBJECT`,
  });
});

afterAll(async () => {
  if (!session) return;
  await callOpenbis(session, "deleteTags", [
    [TAG, `${TAG}-2`].map((code) => dto("tag.id.TagCode", { code })),
    dto("tag.delete.TagDeletionOptions", { reason: "Test of tags" }),
  ]);
  await callOpenbis(session, "logout");
});

describe.runIf(isAllowed)("tags and freezing", () => {
  const taggable = ["COLLECTION", "OBJECT", "DATASET"] as const;

  /** Adds, replaces, and removes a tag, each as after an answer that got lost. */
  async function changeTags(kind: TaggableKind) {
    const { modificationDate } = await load[kind]();
    const send = async (add: string[], remove: string[]) => {
      await sendTagPatch(session, kind, ids[kind], { add, remove });
      await sendTagPatch(session, kind, ids[kind], { add, remove });
      return (await load[kind]()).tags ?? [];
    };
    expect(await send([TAG], [])).toEqual([TAG]);
    expect(await send([`${TAG}-2`], [TAG.toUpperCase()])).toEqual([`${TAG}-2`]);
    expect(await send([], [`${TAG}-2`])).toEqual([]);
    // The entity itself has not changed.
    expect((await load[kind]()).modificationDate).toEqual(modificationDate);
  }

  it.each(taggable)("changes tags: %s", changeTags);

  it("suggests the tags of the user", async () => {
    expect(await fetchOwnTags(session)).toEqual(
      expect.arrayContaining([TAG, `${TAG}-2`]),
    );
  });

  it("does not find what does not exist", async () => {
    expect(
      await categoryOf(
        sendTagPatch(session, "OBJECT", "NO-SUCH-OBJECT", {
          add: [TAG],
          remove: [],
        }),
      ),
    ).not.toBe("no error");
    expect(
      await categoryOf(sendFreeze(session, "OBJECT", "NO-SUCH-OBJECT", [])),
    ).toBe("notFound");
  });

  it.each(["OBJECT", "COLLECTION"] as const)(
    "freezes only the files, on openBIS 7: %s",
    async (kind) => {
      const before = await load[kind]();
      if (!canFilesBeFrozen(before)) {
        // 20.10 has no such files, and would not say so either.
        expect(before).not.toHaveProperty("frozenForFiles");
        expect(
          await categoryOf(sendFreeze(session, kind, ids[kind], ONLY_FILES)),
        ).toBe("validation");
        return;
      }
      await sendFreeze(session, kind, ids[kind], ONLY_FILES);
      expect(await load[kind]()).toMatchObject({
        frozen: false,
        frozenForFiles: true,
      });
      expect(getOpenFlags(await load[kind]())).toEqual(getOpenFlags(before));
    },
  );

  // From the inside out: a frozen container may lock what is in it.
  it.each(["DATASET", "OBJECT", "COLLECTION", "PROJECT", "SPACE"] as const)(
    "freezes: %s, first alone, then with everything else",
    async (kind) => {
      expect((await fetchSpaceRoles(session))(SPACE)).toBe("ADMIN");
      const before = getOpenFlags(await load[kind]());
      expect(before.length).toBeGreaterThan(0);

      await sendFreeze(session, kind, ids[kind], []);
      const alone = await load[kind]();
      expect(alone.frozen).toBe(true);
      expect(getOpenFlags(alone)).toEqual(before);

      await sendFreeze(session, kind, ids[kind], before);
      expect(getOpenFlags(await load[kind]())).toEqual([]);
    },
  );

  it.each(taggable)("changes tags when frozen: %s", changeTags);
});
