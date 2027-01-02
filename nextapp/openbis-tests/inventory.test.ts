import { afterAll, beforeAll, expect, it } from "vitest";

import { getSpaceUse, type ElnSettings } from "@/lib/eln/inventory";
import { createSpace } from "@/lib/openbis/createEntity";
import {
  fetchElnSettings,
  fetchInventory,
  sendSpaceUse,
} from "@/lib/openbis/elnSettings";
import { getServerCapabilities } from "@/lib/openbis/getServerCapabilities";
import { callOpenbis, dto, type OpenbisSession } from "@/lib/openbis/rpc";
import { sendDeletion } from "@/lib/openbis/sendDeletion";
import { connect } from "./connection";
import { mayWrite, removeSpace } from "./testSpace";

const GROUP = `NLB${Date.now()}`;
const code = (name: string) => `${GROUP}_${name}`;

/** They change the settings of the ELN, and put them back afterwards. */
const writes = it.runIf(mayWrite);

let session: OpenbisSession;
/** JSON of the settings before the tests; `null` if nobody has saved any. */
let before: string | null;
let property: string;

const loadGeneral = async () =>
  (await fetchElnSettings(session)).find(({ group }) => !group) as ElnSettings;

const save = async (json: string | null) =>
  callOpenbis(session, "updateSamples", [
    [
      dto("sample.update.SampleUpdate", {
        sampleId: dto("sample.id.SamplePermId", {
          permId: (await loadGeneral()).id,
        }),
        properties: { [property]: json },
      }),
    ],
  ]);

const loadUse = async (space: string) =>
  getSpaceUse(await fetchElnSettings(session))(space);

beforeAll(async () => {
  session = await connect();
  const { dollarInternalCodes } = await getServerCapabilities(session);
  property = dollarInternalCodes ? "$ELN_SETTINGS" : "ELN_SETTINGS";
  const { values } = await loadGeneral();
  before = values && Object.keys(values).length ? JSON.stringify(values) : null;
});

afterAll(async () => {
  if (mayWrite) await save(before);
});

writes("puts a new space into the inventory until it is deleted", async () => {
  await save(null);
  const created = await createSpace(session, {
    code: code("CHEMICALS"),
    inventory: "INVENTORY",
  });
  expect(created).toMatchObject({ ok: true, permId: code("CHEMICALS") });
  expect(await loadUse(code("CHEMICALS"))).toBe("INVENTORY");
  // The defaults of the ELN still apply.
  expect(await loadUse("METHODS")).toBe("INVENTORY");
  expect(await loadUse("PUBLICATIONS")).toBe("INVENTORY_READ_ONLY");

  const taken = await createSpace(session, {
    code: code("CHEMICALS"),
    inventory: "INVENTORY",
  });
  expect(taken).toMatchObject({ ok: false, codeError: expect.any(String) });

  await sendDeletion(session, "SPACE", code("CHEMICALS"), "Test");
  expect(await loadUse(code("CHEMICALS"))).toBe("NOTEBOOK");
});

writes("moves a space without touching other settings", async () => {
  await save(JSON.stringify({ mainMenu: { showStock: false } }));
  const name = code("SAFETY");
  await createSpace(session, { code: name });
  try {
    for (const use of [
      "INVENTORY",
      "INVENTORY_READ_ONLY",
      "NOTEBOOK",
    ] as const) {
      await sendSpaceUse(session, name, use);
      expect(await loadUse(name)).toBe(use);
    }
    expect((await loadGeneral()).values?.mainMenu).toEqual({
      showStock: false,
    });
    await expect(
      sendSpaceUse(session, "ELN_SETTINGS", "NOTEBOOK"),
    ).rejects.toThrow();
    const { spaces } = await fetchInventory(session);
    expect(spaces).toContainEqual({
      code: name,
      use: "NOTEBOOK",
      isFixed: false,
    });
  } finally {
    await removeSpace(session, name);
  }
});

writes("gives the group of a space its roles", async () => {
  const groups = [GROUP, `${GROUP}_ADMIN`];
  const toGroupId = (permId: string) =>
    dto("authorizationgroup.id.AuthorizationGroupPermId", { permId });
  await callOpenbis(session, "createAuthorizationGroups", [
    groups.map((group) =>
      dto("authorizationgroup.create.AuthorizationGroupCreation", {
        code: group,
      }),
    ),
  ]);
  const settingsSpace = code("ELN_SETTINGS");
  await createSpace(session, { code: settingsSpace });
  try {
    await callOpenbis(session, "createSamples", [
      [
        dto("sample.create.SampleCreation", {
          code: settingsSpace,
          typeId: dto("entitytype.id.EntityTypePermId", {
            permId: "GENERAL_ELN_SETTINGS",
            entityKind: "SAMPLE",
          }),
          spaceId: dto("space.id.SpacePermId", { permId: settingsSpace }),
          properties: {
            [property]: JSON.stringify({
              inventorySpaces: [],
              inventorySpacesReadOnly: [],
            }),
          },
        }),
      ],
    ]);
    const name = code("METHODS_2");
    expect(
      await createSpace(session, {
        code: name,
        inventory: "INVENTORY_READ_ONLY",
      }),
    ).toMatchObject({ ok: true });
    try {
      const group = (await fetchElnSettings(session)).find(
        (entry) => entry.group === GROUP,
      );
      expect(group?.values?.inventorySpacesReadOnly).toEqual([name]);
      const roles = JSON.stringify(
        await callOpenbis(session, "searchRoleAssignments", [
          dto("roleassignment.search.RoleAssignmentSearchCriteria"),
          dto("roleassignment.fetchoptions.RoleAssignmentFetchOptions", {
            space: dto("space.fetchoptions.SpaceFetchOptions"),
          }),
        ]),
      );
      expect(roles).toContain(name);
    } finally {
      await removeSpace(session, name);
    }
  } finally {
    await removeSpace(session, settingsSpace);
    await callOpenbis(session, "deleteAuthorizationGroups", [
      groups.map(toGroupId),
      dto("authorizationgroup.delete.AuthorizationGroupDeletionOptions", {
        reason: "Test",
      }),
    ]);
  }
});
