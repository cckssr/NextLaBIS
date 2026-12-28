/**
 * The place of an object: its collection, otherwise its project, otherwise its
 * space. The tree puts an object below its parents in the same place.
 */
import type { OpenbisPermId } from "@/lib/model/OpenBISModel";
import type { Ref, SampleDto } from "./dto";
import type { DtoReader } from "./dtoReader";
import { callOpenbis, dto, type OpenbisSession } from "./rpc";
import {
  collections,
  projects,
  spaces,
  withCode,
  WITHOUT_COLLECTION,
  WITHOUT_PROJECT,
  withPermId,
} from "./searchCriteria";
import { toRef } from "./toModel";

export interface Place {
  kind: "SPACE" | "PROJECT" | "COLLECTION";
  /** For a space its code. */
  permId: string;
}

/** What `placeOf` needs of an object. */
export const PLACE_FIELDS = {
  space: dto("space.fetchoptions.SpaceFetchOptions"),
  project: dto("project.fetchoptions.ProjectFetchOptions"),
  experiment: dto("experiment.fetchoptions.ExperimentFetchOptions"),
};

/** `null` for a shared object, which is in no space. */
export function placeOf(reader: DtoReader, ref: Ref<SampleDto>): Place | null {
  const { space, project, experiment } = reader.read(ref);
  if (experiment !== null) return toRef(reader, "COLLECTION", experiment);
  if (project !== null) return toRef(reader, "PROJECT", project);
  return space === null ? null : toRef(reader, "SPACE", space);
}

export const isSamePlace = (a: Place | null, b: Place | null) =>
  a?.kind === b?.kind && a?.permId === b?.permId;

/** Criteria for the objects whose place this is. */
export function withPlace({ kind, permId }: Place): unknown[] {
  switch (kind) {
    case "SPACE":
      // A 20.10 server can be set up without objects in projects. The objects
      // of its collections then have no project either.
      return [spaces(withCode(permId)), WITHOUT_PROJECT, WITHOUT_COLLECTION];
    case "PROJECT":
      return [projects(withPermId(permId)), WITHOUT_COLLECTION];
    case "COLLECTION":
      return [collections(withPermId(permId))];
  }
}

const RELATIVES = dto("sample.fetchoptions.SampleFetchOptions", {
  ...PLACE_FIELDS,
  parents: dto("sample.fetchoptions.SampleFetchOptions", PLACE_FIELDS),
});

/** Loads an object with what `PLACE_FIELDS` names, also of its parents. */
export async function fetchRelatives(
  session: OpenbisSession,
  permId: string,
): Promise<Record<OpenbisPermId, SampleDto>> {
  return callOpenbis(session, "getSamples", [
    [dto("sample.id.SamplePermId", { permId })],
    RELATIVES,
  ]);
}
