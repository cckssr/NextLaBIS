/** The settings of the openBIS ELN, which are JSON in a property of an object. */
import {
  findSettingsOf,
  getSpaceUse,
  isFixedSpace,
  planSpaceUse,
  withoutSpace,
  type ElnSettings,
  type InventoryUse,
  type SpaceUse,
} from "@/lib/eln/inventory";
import type { InventorySettings } from "@/lib/eln/model";
import type {
  PersonDto,
  Ref,
  RoleAssignmentDto,
  SampleDto,
  SearchResultDto,
  SpaceDto,
} from "./dto";
import { createDtoReader } from "./dtoReader";
import { PERSON, PROPERTIES } from "./fetchOptions";
import { getServerCapabilities } from "./getServerCapabilities";
import { OpenbisError } from "./OpenbisError";
import { callOpenbis, dto, type OpenbisSession } from "./rpc";
import { objects, spaces, withObjectType } from "./searchCriteria";

/** End of the codes of the spaces that hold settings. */
const SETTINGS_SPACE = "ELN_SETTINGS";

const SETTINGS = dto("sample.fetchoptions.SampleFetchOptions", {
  properties: PROPERTIES,
  space: dto("space.fetchoptions.SpaceFetchOptions"),
});

/** An administrator can write anything into the JSON of the settings. */
function parseValues(json: unknown): ElnSettings["values"] {
  if (json === undefined || json === null) return {};
  if (typeof json !== "string") return null;
  try {
    const values: unknown = JSON.parse(json);
    return typeof values === "object" &&
      values !== null &&
      !Array.isArray(values)
      ? (values as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

/** Loads the settings that the user may see: of the server, and of groups. */
export async function fetchElnSettings(
  session: OpenbisSession,
): Promise<ElnSettings[]> {
  const result = await callOpenbis<SearchResultDto<SampleDto>>(
    session,
    "searchSamples",
    [objects(withObjectType("GENERAL_ELN_SETTINGS")), SETTINGS],
  );
  const reader = createDtoReader(result);
  return result.objects
    .map((ref) => reader.read(ref))
    .flatMap(({ permId, space, properties }) => {
      const spaceCode = space === null ? "" : reader.read(space).code;
      // As the ELN does: anyone could create such an object in another space.
      if (!spaceCode.endsWith(SETTINGS_SPACE)) return [];
      return {
        id: reader.read(permId).permId,
        group: spaceCode.slice(0, -SETTINGS_SPACE.length).replace(/_$/, ""),
        values: parseValues(
          properties?.$ELN_SETTINGS ?? properties?.ELN_SETTINGS,
        ),
      };
    });
}

async function fetchSpaceCodes(session: OpenbisSession): Promise<string[]> {
  const result = await callOpenbis<SearchResultDto<SpaceDto>>(
    session,
    "searchSpaces",
    [spaces(), dto("space.fetchoptions.SpaceFetchOptions")],
  );
  const reader = createDtoReader(result);
  return result.objects
    .map((ref) => reader.read(ref).code)
    .sort((a, b) => a.localeCompare(b));
}

/** Loads the use of every space, for the page that changes it. */
export async function fetchInventory(
  session: OpenbisSession,
): Promise<InventorySettings> {
  const [settings, codes] = await Promise.all([
    fetchElnSettings(session),
    fetchSpaceCodes(session),
  ]);
  if (settings.length === 0) return { spaces: null };
  const useOf = getSpaceUse(settings);
  return {
    spaces: codes.map((code) => ({
      code,
      use: useOf(code),
      isFixed: isFixedSpace(settings, code),
    })),
  };
}

async function toUpdates(
  session: OpenbisSession,
  settings: readonly ElnSettings[],
) {
  const { dollarInternalCodes } = await getServerCapabilities(session);
  const property = dollarInternalCodes ? "$ELN_SETTINGS" : "ELN_SETTINGS";
  return settings.map(({ id, values }) =>
    dto("sample.update.SampleUpdate", {
      sampleId: dto("sample.id.SamplePermId", { permId: id }),
      properties: { [property]: JSON.stringify(values) },
    }),
  );
}

const noSettings = () =>
  new OpenbisError(
    "validation",
    "The settings of the ELN are missing or not readable",
  );

/** Moves a space to the inventory or the lab notebook. */
export async function sendSpaceUse(
  session: OpenbisSession,
  code: string,
  use: SpaceUse,
): Promise<void> {
  // Loaded just before, so that changes of others in the ELN stay.
  const [settings, codes] = await Promise.all([
    fetchElnSettings(session),
    fetchSpaceCodes(session),
  ]);
  if (!codes.includes(code))
    throw new OpenbisError("notFound", `No space ${code}`);
  const changed =
    use !== getSpaceUse(settings)(code) && isFixedSpace(settings, code)
      ? null
      : planSpaceUse(settings, codes, code, use);
  if (!changed) throw noSettings();
  if (changed.length > 0)
    await callOpenbis(session, "updateSamples", [
      await toUpdates(session, changed),
    ]);
}

/**
 * Removes a deleted space from the settings. Otherwise a new one with the same
 * code would be in the inventory at once.
 */
export async function sendSpaceRemoval(
  session: OpenbisSession,
  code: string,
): Promise<void> {
  const changed = withoutSpace(await fetchElnSettings(session), code);
  if (changed.length > 0)
    await callOpenbis(session, "updateSamples", [
      await toUpdates(session, changed),
    ]);
}

/** Codes of the user groups among these that exist. */
async function fetchGroupCodes(
  session: OpenbisSession,
  codes: readonly string[],
): Promise<string[]> {
  const found = await callOpenbis<Record<string, unknown>>(
    session,
    "getAuthorizationGroups",
    [
      codes.map((permId) =>
        dto("authorizationgroup.id.AuthorizationGroupPermId", { permId }),
      ),
      dto("authorizationgroup.fetchoptions.AuthorizationGroupFetchOptions"),
    ],
  );
  return codes.filter((code) => code in found);
}

/** Users with a role of their own in one of the spaces. */
async function fetchUsersOf(
  session: OpenbisSession,
  isListed: (spaceCode: string) => boolean,
): Promise<string[]> {
  const result = await callOpenbis<
    SearchResultDto<RoleAssignmentDto & { user: Ref<PersonDto> | null }>
  >(session, "searchRoleAssignments", [
    dto("roleassignment.search.RoleAssignmentSearchCriteria"),
    dto("roleassignment.fetchoptions.RoleAssignmentFetchOptions", {
      space: dto("space.fetchoptions.SpaceFetchOptions"),
      user: PERSON,
    }),
  ]);
  const reader = createDtoReader(result);
  const users = result.objects
    .map((ref) => reader.read(ref))
    .flatMap(({ space, user }) =>
      space && user && isListed(reader.read(space).code)
        ? reader.read(user).userId
        : [],
    );
  return [...new Set(users)];
}

/**
 * Creates a space of the inventory, as the service of the ELN does: the users
 * of the other spaces with the same use get a role, or the group the code
 * starts with. Unlike there, openBIS does all of it or nothing.
 */
export async function sendInventorySpace(
  session: OpenbisSession,
  fields: { code: string } & Record<string, unknown>,
  use: InventoryUse,
): Promise<void> {
  const { code } = fields;
  const [settings, codes] = await Promise.all([
    fetchElnSettings(session),
    fetchSpaceCodes(session),
  ]);
  const changed = planSpaceUse(settings, codes, code, use);
  const group = findSettingsOf(settings, code)?.group;
  if (!changed) throw noSettings();

  const groups = group
    ? await fetchGroupCodes(session, [group, `${group}_ADMIN`])
    : [];
  const useOf = getSpaceUse(settings);
  const users = groups.length
    ? []
    : await fetchUsersOf(session, (space) => useOf(space) === use);
  const role = use === "INVENTORY" ? "USER" : "OBSERVER";
  const spaceId = dto("space.id.SpacePermId", { permId: code });
  const creations = [
    ...groups.map((permId) => ({
      role: permId === group ? role : "ADMIN",
      authorizationGroupId: dto(
        "authorizationgroup.id.AuthorizationGroupPermId",
        { permId },
      ),
    })),
    ...users.map((permId) => ({
      role,
      userId: dto("person.id.PersonPermId", { permId }),
    })),
  ].map((assignment) =>
    dto("roleassignment.create.RoleAssignmentCreation", {
      ...assignment,
      spaceId,
    }),
  );

  await callOpenbis(session, "executeOperations", [
    [
      dto("space.create.CreateSpacesOperation", {
        creations: [dto("space.create.SpaceCreation", fields)],
      }),
      ...(creations.length
        ? [
            dto("roleassignment.create.CreateRoleAssignmentsOperation", {
              creations,
            }),
          ]
        : []),
      ...(changed.length
        ? [
            dto("sample.update.UpdateSamplesOperation", {
              updates: await toUpdates(session, changed),
            }),
          ]
        : []),
    ],
    dto("operation.SynchronousOperationExecutionOptions"),
  ]);
}
