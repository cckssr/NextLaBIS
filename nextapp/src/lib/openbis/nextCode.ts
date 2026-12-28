import type { TypedCreatableKind } from "@/lib/entities/newEntity";
import type { SearchResultDto } from "./dto";
import { createDtoReader } from "./dtoReader";
import { OpenbisError } from "./OpenbisError";
import { callOpenbis, dto, type OpenbisSession } from "./rpc";
import {
  collections,
  objects,
  projects,
  spaces,
  withCode,
  withCodeStart,
  withPermId,
} from "./searchCriteria";

/** Where a generated code must not exist yet. */
export interface CodeScope {
  kind: TypedCreatableKind;
  spaceCode: string;
  projectId: string;
}

/** The highest number behind the prefix, among the entities the user sees. */
export async function fetchHighestNumber(
  session: OpenbisSession,
  { kind, spaceCode, projectId }: CodeScope,
  prefix: string,
): Promise<number> {
  const [method, criteria, options] =
    kind === "OBJECT"
      ? ([
          "searchSamples",
          // Without objects in projects, a 20.10 server allows a code only
          // once per space.
          objects(spaces(withCode(spaceCode)), withCodeStart(prefix)),
          "sample.fetchoptions.SampleFetchOptions",
        ] as const)
      : ([
          "searchExperiments",
          collections(projects(withPermId(projectId)), withCodeStart(prefix)),
          "experiment.fetchoptions.ExperimentFetchOptions",
        ] as const);
  const result = await callOpenbis<SearchResultDto<{ code: string }>>(
    session,
    method,
    [criteria, dto(options)],
  );
  const reader = createDtoReader(result);
  const numbers = result.objects
    .map((ref) => reader.read(ref).code.slice(prefix.length))
    // Longer ones are no count, e.g. a date with a time.
    .filter((rest) => /^\d{1,9}$/.test(rest))
    .map(Number);
  return numbers.reduce((a, b) => Math.max(a, b), 0);
}

/**
 * The next number for an object of a type, from the service the ELN uses, so
 * that both count on together (decision 16).
 *
 * @returns `null` if the server has no ELN
 */
export async function fetchNextNumberOfType(
  session: OpenbisSession,
  typeCode: string,
): Promise<number | null> {
  try {
    return await callOpenbis<number | null>(session, "executeCustomASService", [
      dto("service.id.CustomASServiceCode", { permId: "as-eln-lims-api" }),
      dto("service.CustomASServiceExecutionOptions", {
        parameters: {
          method: "getNextSequenceForType",
          sampleTypeCode: typeCode,
        },
      }),
    ]);
  } catch (error) {
    if (error instanceof OpenbisError && error.category !== "session")
      return null;
    throw error;
  }
}
