import type { CreatableKind, TypedEntityKind } from "@/lib/entities/newEntity";
import { callOpenbis, dto, type OpenbisSession } from "./rpc";

/** openBIS tells the rights for a new entity by an identifier nobody has. */
const NEW_CODE = "NEXTLABIS_NEW_ENTITY";

type Kind = CreatableKind | TypedEntityKind;

const toNewId = (kind: Kind, identifier: string) => {
  switch (kind) {
    case "PROJECT":
      return dto("project.id.ProjectIdentifier", { identifier });
    case "COLLECTION":
      return dto("experiment.id.ExperimentIdentifier", { identifier });
    case "OBJECT":
      return dto("sample.id.SampleIdentifier", { identifier });
    case "DATASET":
      // Datasets have no identifier, but openBIS reads the place from a path.
      return dto("dataset.id.DataSetPermId", { permId: identifier });
  }
};

/**
 * Finds out where the user has the right to create entities of a kind. Where
 * something is frozen, openBIS refuses them anyway.
 *
 * @param places Identifiers of spaces (`/LAB`) for projects, of projects
 *   (`/LAB/PROJECT`) for collections, and of both for objects and datasets. The user has
 *   to see them: openBIS fails for an unknown one.
 * @returns Those of the places where the user can
 */
export async function fetchCreatablePlaces(
  session: OpenbisSession,
  kind: Kind,
  places: readonly string[],
): Promise<Set<string>> {
  if (places.length === 0) return new Set();
  const rights = await callOpenbis<Record<string, { rights: string[] }>>(
    session,
    "getRights",
    [
      places.map((place) => toNewId(kind, `${place}/${NEW_CODE}`)),
      dto("rights.fetchoptions.RightsFetchOptions"),
    ],
  );
  return new Set(
    places.filter((place) =>
      rights[`${place}/${NEW_CODE}`]?.rights.includes("CREATE"),
    ),
  );
}

/** Whether the user has the right to create an entity of a kind in one place. */
export async function fetchCanCreate(
  session: OpenbisSession,
  kind: Kind,
  place: string,
): Promise<boolean> {
  return (await fetchCreatablePlaces(session, kind, [place])).has(place);
}
