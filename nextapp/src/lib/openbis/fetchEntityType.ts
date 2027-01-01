import type { NewEntity, TypedEntityKind } from "@/lib/entities/newEntity";
import type { TypeKind } from "@/lib/masterdata/model";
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

/** What openBIS calls a kind. */
export const toDtoKind = (kind: TypeKind) => REQUESTS[kind].entityKind;

export const toTypeId = (kind: TypeKind, code: string) =>
  dto("entitytype.id.EntityTypePermId", {
    permId: code,
    entityKind: toDtoKind(kind),
  });

/** Loads a type as openBIS sends it, and its properties; `null` without one. */
export async function fetchEntityTypeDto(
  session: OpenbisSession,
  kind: TypeKind,
  code: string,
) {
  const result = await callOpenbis<Record<string, EntityTypeDto>>(
    session,
    REQUESTS[kind].method,
    [[toTypeId(kind, code)], PAGE_TYPE[kind]],
  );
  const [type] = Object.values(result);
  if (!type) return null;
  const reader = createDtoReader(result);
  return {
    type,
    assignments: toAssignments(reader, type),
    validationPlugin: type.validationPlugin
      ? reader.read(type.validationPlugin).name
      : undefined,
  };
}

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
  const found = await fetchEntityTypeDto(session, kind, code);
  if (!found) return null;
  const { type, assignments } = found;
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
    assignments,
  };
}
