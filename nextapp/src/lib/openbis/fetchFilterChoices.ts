import type { EntityRef, PersonRef } from "@/lib/model/OpenBISModel";
import type { ChoiceSource } from "@/lib/search/model";
import {
  toPersonChoice,
  toPlaceChoice,
  type FilterChoice,
} from "@/lib/search/searchFilters";
import type {
  ExperimentDto,
  PersonDto,
  ProjectDto,
  Ref,
  SpaceDto,
} from "./dto";
import { createDtoReader, type DtoReader } from "./dtoReader";
import { PERSON } from "./fetchOptions";
import { callOpenbis, dto, type OpenbisSession } from "./rpc";
import { collections, projects, spaces } from "./searchCriteria";
import { toPerson, toRef } from "./toModel";

type PlaceKind = "SPACE" | "PROJECT" | "COLLECTION";
type PlaceDto = SpaceDto | ProjectDto | ExperimentDto;

const PLACES: Record<
  PlaceKind,
  { name: string; criteria: unknown; row: unknown }
> = {
  SPACE: {
    name: "Spaces",
    criteria: spaces(),
    row: dto("space.fetchoptions.SpaceFetchOptions"),
  },
  PROJECT: {
    name: "Projects",
    criteria: projects(),
    row: dto("project.fetchoptions.ProjectFetchOptions"),
  },
  COLLECTION: {
    name: "Experiments",
    criteria: collections(),
    row: dto("experiment.fetchoptions.ExperimentFetchOptions"),
  },
};

/** Everything a search finds, each translated. */
export async function searchAll<TDto, T>(
  session: OpenbisSession,
  method: string,
  criteria: unknown,
  fetchOptions: unknown,
  translate: (reader: DtoReader, ref: TDto) => T,
): Promise<T[]> {
  const result = await callOpenbis<{ objects: TDto[] }>(session, method, [
    criteria,
    fetchOptions,
  ]);
  const reader = createDtoReader(result);
  return result.objects.map((ref) => translate(reader, ref));
}

const fetchPlaces = (
  session: OpenbisSession,
  kind: PlaceKind,
): Promise<EntityRef[]> =>
  searchAll(
    session,
    `search${PLACES[kind].name}`,
    PLACES[kind].criteria,
    PLACES[kind].row,
    (reader, ref: Ref<PlaceDto>) => toRef(reader, kind, ref),
  );

/** What a place holds is not a place for all kinds of entities. */
const PLACE_KINDS: Record<Exclude<ChoiceSource, "persons">, PlaceKind[]> = {
  spaces: ["SPACE"],
  projects: ["SPACE", "PROJECT"],
  collections: ["SPACE", "PROJECT", "COLLECTION"],
};

/** All choices of a filter: the places in the order of their paths, or persons. */
export async function fetchFilterChoices(
  session: OpenbisSession,
  source: ChoiceSource,
): Promise<FilterChoice[]> {
  const choices =
    source === "persons"
      ? await searchAll(
          session,
          "searchPersons",
          dto("person.search.PersonSearchCriteria"),
          PERSON,
          (reader, ref: Ref<PersonDto>) => toPerson(reader, ref),
        ).then((persons) =>
          persons.flatMap((person) => (person ? toPersonChoice(person) : [])),
        )
      : await Promise.all(
          PLACE_KINDS[source].map((kind) => fetchPlaces(session, kind)),
        ).then((places) => places.flat().map(toPlaceChoice));
  return choices.sort((a, b) => a.label.localeCompare(b.label));
}

/** The persons with these user IDs whom the user may see. */
export async function fetchPersons(
  session: OpenbisSession,
  userIds: readonly string[],
): Promise<PersonRef[]> {
  if (userIds.length === 0) return [];
  const found = await callOpenbis<Record<string, Ref<PersonDto>>>(
    session,
    "getPersons",
    [
      userIds.map((permId) => dto("person.id.PersonPermId", { permId })),
      PERSON,
    ],
  );
  const reader = createDtoReader(found);
  return Object.values(found).flatMap((ref) => toPerson(reader, ref) ?? []);
}
