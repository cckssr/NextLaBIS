import {
  navigationKey,
  type NavigationNode,
  type NavigationQuery,
} from "@/lib/navigation/model";
import type {
  ExperimentDto,
  ProjectDto,
  Ref,
  SampleDto,
  SearchResultDto,
} from "./dto";
import { createDtoReader, type DtoReader } from "./dtoReader";
import { NAMED_TYPE, PROPERTIES } from "./fetchOptions";
import { callOpenbis, dto, type OpenbisSession } from "./rpc";
import {
  anyCollections,
  anyObjects,
  collections,
  objects,
  projects,
  spaces,
  withCode,
  withCodePart,
  withNamePart,
  withPermId,
} from "./searchCriteria";
import { toName, toRef } from "./toModel";

/** Of each kind. With more, the entries still missing are asked one by one. */
const MAX_MATCHES = 1000;

const SPACE = dto("space.fetchoptions.SpaceFetchOptions");
const PROJECT = dto("project.fetchoptions.ProjectFetchOptions", {
  space: SPACE,
});
const COLLECTION = dto("experiment.fetchoptions.ExperimentFetchOptions", {
  project: PROJECT,
});
const OBJECT = dto("sample.fetchoptions.SampleFetchOptions", {
  space: SPACE,
  project: PROJECT,
  experiment: COLLECTION,
});

/** What `toName` needs, by method; projects have no name. */
const NAME_FIELDS: Record<string, Record<string, unknown>> = {
  searchExperiments: { type: NAMED_TYPE.COLLECTION, properties: PROPERTIES },
  searchSamples: { type: NAMED_TYPE.OBJECT, properties: PROPERTIES },
};

/** Each search as method, criteria, and fetch options. */
type Search = [string, unknown, Record<string, unknown>];

/** Searches for everything below a place that matches; `null` is the root. */
function searchesBelow(
  place: NavigationQuery["parent"],
  text: string,
): Search[] {
  const projectSearch = (...inPlace: unknown[]): Search => [
    "searchProjects",
    projects(...inPlace, withCodePart(text)),
    PROJECT,
  ];
  const collectionSearch = (...inPlace: unknown[]): Search => [
    "searchExperiments",
    collections(
      ...inPlace,
      anyCollections(withCodePart(text), withNamePart(text)),
    ),
    COLLECTION,
  ];
  const objectSearch = (...inPlace: unknown[]): Search => [
    "searchSamples",
    objects(...inPlace, anyObjects(withCodePart(text), withNamePart(text))),
    OBJECT,
  ];

  if (place === null)
    return [projectSearch(), collectionSearch(), objectSearch()];
  switch (place.kind) {
    case "SPACE": {
      const space = spaces(withCode(place.permId));
      return [
        projectSearch(space),
        collectionSearch(projects(space)),
        objectSearch(space),
      ];
    }
    case "PROJECT": {
      const project = projects(withPermId(place.permId));
      return [
        collectionSearch(project),
        // The objects of a collection can lack the project.
        objectSearch(anyObjects(project, collections(project))),
      ];
    }
    case "COLLECTION":
      return [objectSearch(collections(withPermId(place.permId)))];
    default:
      return [];
  }
}

type Match = Pick<SampleDto, "code"> &
  Partial<Pick<SampleDto, "space" | "project" | "experiment">>;

/** The collection, project, and space a match is in. */
function keysAbove(reader: DtoReader, ref: Ref<Match>): string[] {
  const { space, project, experiment } = reader.read(ref);
  return [
    ...(experiment
      ? [
          navigationKey(toRef(reader, "COLLECTION", experiment)),
          ...keysAbove(reader, experiment as Ref<ExperimentDto>),
        ]
      : []),
    ...(project
      ? [
          navigationKey(toRef(reader, "PROJECT", project)),
          ...keysAbove(reader, project as Ref<ProjectDto>),
        ]
      : []),
    ...(space ? [navigationKey(toRef(reader, "SPACE", space))] : []),
  ];
}

/** Whether the code or the name of a match contains the text. */
function hasText(
  reader: DtoReader,
  ref: Ref<Match>,
  hasNames: boolean,
  text: string,
): boolean {
  const { code } = reader.read(ref);
  const name = hasNames
    ? toName(reader, reader.read(ref as Ref<ExperimentDto | SampleDto>))
    : null;
  return [code, name].some((value) =>
    value?.toLowerCase().includes(text.toLowerCase()),
  );
}

const run = (
  session: OpenbisSession,
  [method, criteria, fetchOptions]: Search,
  count: number,
) =>
  callOpenbis<SearchResultDto<Match>>(session, method, [
    criteria,
    { ...fetchOptions, from: 0, count },
  ]);

/**
 * Finds the spaces, projects, or collections of one level that have something
 * below them whose name or code contains the text.
 *
 * @param nodes The entries of the level
 * @returns Whether an entry of the level is one of them
 */
export async function fetchNavigationMatches(
  session: OpenbisSession,
  parent: NavigationQuery["parent"],
  nodes: readonly NavigationNode[],
  text: string,
): Promise<(node: NavigationNode) => boolean> {
  // The search finds any character for a backslash (`escapeWildcards`), so its
  // matches are checked here. Beyond MAX_MATCHES, an entry can remain that has
  // no match below it.
  const isInexact = text.includes("\\");
  const results = await Promise.all(
    searchesBelow(parent, text).map(async ([method, criteria, options]) => {
      const nameFields = isInexact ? NAME_FIELDS[method] : undefined;
      const result = await run(
        session,
        [method, criteria, { ...options, ...nameFields }],
        MAX_MATCHES,
      );
      return { result, hasNames: nameFields !== undefined };
    }),
  );
  const withMatches = new Set(
    results.flatMap(({ result, hasNames }) => {
      const reader = createDtoReader(result);
      return result.objects
        .filter((ref) => !isInexact || hasText(reader, ref, hasNames, text))
        .flatMap((ref) => keysAbove(reader, ref));
    }),
  );
  const hasMatches = (node: NavigationNode) =>
    withMatches.has(navigationKey(node));
  if (results.every(({ result }) => result.totalCount <= MAX_MATCHES))
    return hasMatches;

  await Promise.all(
    nodes
      .filter((node) => !hasMatches(node))
      .map(async (node) => {
        const counts = await Promise.all(
          searchesBelow(node, text).map((search) => run(session, search, 0)),
        );
        if (counts.some(({ totalCount }) => totalCount > 0))
          withMatches.add(navigationKey(node));
      }),
  );
  return hasMatches;
}
