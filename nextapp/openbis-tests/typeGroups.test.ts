import { afterAll, beforeAll, expect, it } from "vitest";

import { groupsOfType } from "@/lib/masterdata/typeGroups";
import { EMPTY_ENTITY_TYPE } from "@/lib/masterdata/typeSettings";
import { getServerCapabilities } from "@/lib/openbis/getServerCapabilities";
import type { OpenbisSession } from "@/lib/openbis/rpc";
import {
  sendEntityTypeDeletion,
  sendNewEntityType,
  toTypeFailure,
} from "@/lib/openbis/sendTypeSettings";
import {
  fetchTypeGroups,
  sendGroupsOfType,
  sendNewTypeGroup,
  sendTypeGroupChange,
  sendTypeGroupDeletion,
} from "@/lib/openbis/typeGroups";
import { connect } from "./connection";
import { mayWrite } from "./testSpace";

const stamp = Date.now();
const code = (name: string) => `NLB_GROUP_${name}_${stamp}`;
const TYPES = [code("TYPE_1"), code("TYPE_2")];

let session: OpenbisSession;
let hasGroups = false;

beforeAll(async () => {
  session = await connect();
  hasGroups = (await getServerCapabilities(session)).typeGroups;
  if (!mayWrite || !hasGroups) return;
  for (const type of TYPES)
    await sendNewEntityType(session, "OBJECT", {
      ...EMPTY_ENTITY_TYPE,
      code: type,
      generatedCodePrefix: "NLB",
    });
});

afterAll(async () => {
  if (!mayWrite || !hasGroups) return;
  for (const group of await fetchTypeGroups(session))
    if (group.code.endsWith(`_${stamp}`) && !group.lockedBecause)
      await sendTypeGroupDeletion(session, group.code);
  await sendEntityTypeDeletion(session, "OBJECT", TYPES[1]);
});

const typesIn = async (name: string) =>
  (await fetchTypeGroups(session)).find((group) => group.code === code(name))
    ?.typeCodes;

it.runIf(mayWrite)("creates, changes, and deletes a group", async (context) => {
  // Only openBIS 7 has them.
  if (!hasGroups) return context.skip();
  await sendNewTypeGroup(session, { code: code("A"), typeCodes: [TYPES[0]] });
  await sendNewTypeGroup(session, { code: code("B"), typeCodes: [] });
  expect(await typesIn("A")).toEqual([TYPES[0]]);

  // New code and types in one step, also with what is there already.
  await sendTypeGroupChange(session, code("A"), {
    code: code("C"),
    added: TYPES,
    removed: [],
  });
  expect(await typesIn("A")).toBeUndefined();
  expect(await typesIn("C")).toEqual(TYPES);

  const taken = await sendTypeGroupChange(session, code("B"), {
    code: code("C"),
    added: [],
    removed: [],
  }).catch(toTypeFailure);
  expect(taken).toMatchObject({ fieldErrors: { code: expect.any(String) } });

  await sendGroupsOfType(session, TYPES[1], {
    added: [code("B")],
    removed: [code("C"), code("B")],
  });
  expect(groupsOfType(await fetchTypeGroups(session), TYPES[1])).toEqual([
    code("B"),
  ]);

  // Groups do not stop the deletion of a type, nor types that of a group.
  await sendEntityTypeDeletion(session, "OBJECT", TYPES[0]);
  expect(await typesIn("C")).toEqual([]);
  await sendTypeGroupDeletion(session, code("B"));
  expect(await typesIn("B")).toBeUndefined();
});
