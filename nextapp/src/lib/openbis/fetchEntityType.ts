import type { NewEntity, TypedEntityKind } from "@/lib/entities/newEntity";
import type { EntityTypeDto } from "./dto";
import { createDtoReader } from "./dtoReader";
import { PAGE_TYPE } from "./fetchOptions";
import { callOpenbis, dto, type OpenbisSession } from "./rpc";
import { toAssignments } from "./toModel";

const REQUESTS = {
  COLLECTION: { method: "getExperimentTypes", entityKind: "EXPERIMENT" },
  OBJECT: { method: "getSampleTypes", entityKind: "SAMPLE" },
  DATASET: { method: "getDataSetTypes", entityKind: "DATA_SET" },
};

export const toTypeId = (kind: TypedEntityKind, code: string) =>
  dto("entitytype.id.EntityTypePermId", {
    permId: code,
    entityKind: REQUESTS[kind].entityKind,
  });

/**
 * Loads a type with all about its properties.
 *
 * @returns `null` if there is no such type
 */
export async function fetchEntityType(
  session: OpenbisSession,
  kind: TypedEntityKind,
  code: string,
): Promise<Pick<NewEntity, "type" | "assignments"> | null> {
  const result = await callOpenbis<Record<string, EntityTypeDto>>(
    session,
    REQUESTS[kind].method,
    [[toTypeId(kind, code)], PAGE_TYPE[kind]],
  );
  const [type] = Object.values(result);
  if (!type) return null;
  return {
    type: {
      code: type.code,
      description: type.description || undefined,
      ...(kind === "OBJECT" && {
        // openBIS stores all codes in uppercase.
        generatedCodePrefix: (
          type.generatedCodePrefix || type.code
        ).toUpperCase(),
      }),
    },
    assignments: toAssignments(createDtoReader(result), type),
  };
}
