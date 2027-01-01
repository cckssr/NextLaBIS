import type { DashboardOverview } from "@/lib/dashboard/model";
import type { SpaceDisplayData } from "@/types/openbis";
import { formatUserName } from "@/lib/utils/userFunctions";
import type { SearchResultDto, SpaceDto } from "./dto";
import { createDtoReader, type DtoReader } from "./dtoReader";
import { PERSON } from "./fetchOptions";
import {
  canCreateSpaces,
  fetchOwnRoles,
  toSpaceRoles,
} from "./fetchSpaceRoles";
import { callOpenbis, dto, type OpenbisSession } from "./rpc";
import { collections, projects, spaces, withCode } from "./searchCriteria";
import { toProject, toSpace } from "./toModel";

const SPACE = dto("space.fetchoptions.SpaceFetchOptions", {
  registrator: PERSON,
  projects: dto("project.fetchoptions.ProjectFetchOptions", {
    modifier: PERSON,
  }),
});

/** Only `totalCount` is of interest. */
const COUNT_COLLECTIONS = dto(
  "experiment.fetchoptions.ExperimentFetchOptions",
  {
    from: 0,
    count: 0,
  },
);

/**
 * A space with its last change. openBIS does not change the date of a space
 * when something in it changes, but that of a project when a collection or
 * object is added to it.
 */
function toDisplayData(reader: DtoReader, dto: SpaceDto): SpaceDisplayData {
  const space = toSpace(reader, dto);
  const changes = [
    { date: space.modificationDate, person: space.registrator },
    ...(dto.projects ?? []).map((ref) => {
      const { modificationDate, modifier } = toProject(reader, ref);
      return { date: modificationDate, person: modifier };
    }),
  ];
  const last = changes.reduce((a, b) => (b.date > a.date ? b : a));
  return {
    code: space.code,
    description: space.description,
    modificationDate: last.date,
    modifiedBy: formatUserName(last.person),
    numberOfProjects: dto.projects?.length,
  };
}

/**
 * Loads the spaces with the latest changes, newest first.
 *
 * @param maxSpaces How many the dashboard shows; all without it
 */
export async function fetchDashboardOverview(
  session: OpenbisSession,
  maxSpaces?: number,
): Promise<DashboardOverview> {
  const [result, ownRoles] = await Promise.all([
    callOpenbis<SearchResultDto<SpaceDto>>(session, "searchSpaces", [
      spaces(),
      SPACE,
    ]),
    fetchOwnRoles(session),
  ]);
  const reader = createDtoReader(result);
  const shown = result.objects
    .map((ref) => toDisplayData(reader, reader.read(ref)))
    .sort((a, b) => +b.modificationDate - +a.modificationDate)
    .slice(0, maxSpaces);

  const counts = await Promise.all(
    shown.map(({ code }) =>
      callOpenbis<SearchResultDto<never>>(session, "searchExperiments", [
        collections(projects(spaces(withCode(code)))),
        COUNT_COLLECTIONS,
      ]),
    ),
  );
  const roleIn = toSpaceRoles(ownRoles);
  return {
    spaces: shown.map((space, i) => ({
      ...space,
      numberOfCollections: counts[i].totalCount,
      spaceRights: roleIn(space.code),
    })),
    total: result.objects.length,
    canCreateSpace: canCreateSpaces(ownRoles),
  };
}
