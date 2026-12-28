import { afterAll, beforeAll, expect, it } from "vitest";

import { buildHistory } from "@/lib/history/buildHistory";
import { buildState } from "@/lib/history/buildState";
import { DEFAULT_HISTORY_VIEW } from "@/lib/history/historyView";
import type { HistoryKind } from "@/lib/history/model";
import type { OpenbisPermId } from "@/lib/model/OpenBISModel";
import type { SampleDto, SearchResultDto } from "@/lib/openbis/dto";
import { createDtoReader } from "@/lib/openbis/dtoReader";
import { fetchHistory } from "@/lib/openbis/fetchHistory";
import { fetchObjectOverview } from "@/lib/openbis/fetchObjectOverview";
import { callOpenbis, dto, type OpenbisSession } from "@/lib/openbis/rpc";
import { sendDeletion, sendRestore } from "@/lib/openbis/sendDeletion";
import { sendMove } from "@/lib/openbis/sendMove";
import { updateEntity } from "@/lib/openbis/updateEntity";
import { connect } from "./connection";
import {
  createSimple,
  createTestSpace,
  mayWrite,
  type TestSpace,
} from "./testSpace";

const MAX_OBJECTS = Number(process.env.OPENBIS_TEST_MAX_OBJECTS ?? 300);

// The second test writes, only in a space of its own that it deletes again.
if (!mayWrite)
  console.log("New history is not tested: OPENBIS_TEST_WRITE is not 1");

let session: OpenbisSession;
let space: TestSpace | undefined;

beforeAll(async () => {
  session = await connect();
  if (mayWrite) space = await createTestSpace(session, "HISTORY");
});

afterAll(async () => {
  await space?.remove();
  if (session) await callOpenbis(session, "logout");
});

async function read(kind: HistoryKind, permId: string) {
  const stored = await fetchHistory(session, kind, permId);
  if (!stored) throw new Error(`${kind} ${permId} has no history`);
  return buildHistory(stored, DEFAULT_HISTORY_VIEW);
}

/** Several values in any order, and one value like a list with only it. */
const toComparable = (value: unknown) => [value].flat(2).map(String).sort();

it("ends with the values the objects have now", async () => {
  const found = await callOpenbis<SearchResultDto<SampleDto>>(
    session,
    "searchSamples",
    [
      dto("sample.search.SampleSearchCriteria"),
      dto("sample.fetchoptions.SampleFetchOptions", {
        from: 0,
        count: MAX_OBJECTS,
      }),
    ],
  );
  const reader = createDtoReader(found);
  let count = 0;
  for (const ref of found.objects) {
    const { permId } = reader.read(reader.read(ref).permId);
    const [history, overview] = await Promise.all([
      fetchHistory(session, "OBJECT", permId),
      fetchObjectOverview(session, permId),
    ]);
    const computed = new Set(
      overview?.assignments
        .filter(({ plugin }) => plugin?.type === "DYNAMIC_PROPERTY")
        .map(({ propertyType }) => propertyType.code),
    );
    const current: Record<string, unknown[]> = {};
    for (const entry of history?.entries ?? [])
      if (entry.type === "value" && entry.to === null)
        (current[entry.code] ??= []).push(entry.value);
    for (const [code, value] of Object.entries(
      overview?.object.properties ?? {},
    )) {
      if (computed.has(code)) continue;
      expect(toComparable(current[code]), `${permId} ${code}`).toEqual(
        toComparable(value),
      );
      count++;
    }
  }
  console.log(`Compared ${count} values of ${found.objects.length} objects`);
});

it.runIf(mayWrite)("records what the app changes", async () => {
  const create = (kind: "COLLECTION" | "OBJECT", code: string) =>
    createSimple(session, space!.code, {
      kind,
      code,
      ...(kind === "OBJECT" && {
        collection: `/${space!.code}/PROJECT/FIRST`,
      }),
    });
  const first = await create("COLLECTION", "FIRST");
  const second = await create("COLLECTION", "SECOND");
  const parent = await create("OBJECT", "PARENT");
  const child = await create("OBJECT", "CHILD");

  await updateEntity(session, "OBJECT", child, {
    parents: { add: [parent], remove: [] },
  });
  await sendMove(session, "OBJECT", child, {
    kind: "COLLECTION",
    permId: second as OpenbisPermId,
  });
  await updateEntity(session, "OBJECT", child, {
    parents: { add: [], remove: [parent] },
  });

  const ref = (permId: string) => ({ kind: "OBJECT", permId });
  const { items } = await read("OBJECT", child);
  expect(items).toMatchObject([
    {
      person: null,
      changes: [{ relation: "parent", removed: { entities: [ref(parent)] } }],
    },
    {
      changes: [
        {
          type: "move",
          from: { kind: "COLLECTION", permId: first },
          to: { kind: "COLLECTION", permId: second },
        },
      ],
    },
    { changes: [{ relation: "parent", added: { entities: [ref(parent)] } }] },
    { isRegistration: true, changes: [{ type: "move", from: null }] },
  ]);
  expect(items[1].person).not.toBeNull();

  // Each state has the links of its time.
  const stored = (await fetchHistory(session, "OBJECT", child))!;
  const linksAt = (item: number) =>
    buildState(stored, items[item].time)!.links.map(({ relation, then }) => [
      relation,
      then.entities[0]?.permId ?? null,
    ]);
  expect(linksAt(3)).toEqual([["place", first]]);
  expect(linksAt(2)).toEqual([
    ["place", first],
    ["parent", parent],
  ]);
  expect(linksAt(0)).toEqual([["place", second]]);

  // The other ends know the same.
  expect((await read("OBJECT", parent)).counts).toEqual({ relations: 2 });
  expect((await read("COLLECTION", second)).items[0].changes).toMatchObject([
    { relation: "content", added: { entities: [ref(child)] } },
  ]);
  expect((await read("PROJECT", space!.projectId)).counts).toEqual({
    contents: 2,
  });

  // The way through the trash is no change.
  const before = (await read("COLLECTION", second)).items.length;
  const deletion = await sendDeletion(session, "OBJECT", child, "Test");
  await sendRestore(session, deletion!);
  expect((await read("COLLECTION", second)).items).toHaveLength(before);
});
