import type { OpenbisEntityKind } from "@/lib/model/OpenBISModel";
import type { ProjectCreation } from "@/lib/projects/model";
import type { SpaceCreation } from "@/lib/spaces/model";
import type { EntityCreation, TypedCreatableKind } from "./newEntity";
import { isPropertyValues, isRecord, isTextList } from "./requestBody";

/** What the browser sends to create an entity, with its kind. */
export type AnyEntityCreation =
  | { kind: "SPACE"; data: SpaceCreation }
  | { kind: "PROJECT"; data: ProjectCreation }
  | { kind: TypedCreatableKind; data: EntityCreation };

const isText = (value: unknown) => typeof value === "string";

type Checks<T> = Record<keyof T, (value: unknown) => boolean>;

const optional = (check: (value: unknown) => boolean) => (value: unknown) =>
  value === undefined || check(value);

const SPACE_CHECKS: Checks<SpaceCreation> = {
  code: isText,
  description: optional(isText),
};

const PROJECT_CHECKS: Checks<ProjectCreation> = {
  placeId: isText,
  code: isText,
  description: optional(isText),
};

const TYPED_CHECKS: Checks<EntityCreation> = {
  typeCode: isText,
  placeId: isText,
  code: optional(isText),
  properties: isPropertyValues,
  parents: optional(isTextList),
  children: optional(isTextList),
};

/** Whether the body has all fields in their form, and no others. */
function matches<T>(body: Record<string, unknown>, checks: Checks<T>) {
  const fields = Object.keys(checks) as (keyof T & string)[];
  return (
    fields.every((field) => checks[field](body[field])) &&
    Object.keys(body).every((field) => field in checks)
  );
}

/**
 * Reads the new entity a browser sent.
 *
 * @returns `null` if it is none of this kind
 */
export function parseEntityCreation(
  kind: OpenbisEntityKind,
  body: unknown,
): AnyEntityCreation | null {
  if (!isRecord(body)) return null;
  if (kind === "SPACE")
    return matches(body, SPACE_CHECKS)
      ? { kind, data: body as unknown as SpaceCreation }
      : null;
  if (kind === "PROJECT")
    return matches(body, PROJECT_CHECKS)
      ? { kind, data: body as unknown as ProjectCreation }
      : null;
  if (kind !== "COLLECTION" && kind !== "OBJECT") return null;
  const hasLinks = "parents" in body || "children" in body;
  return matches(body, TYPED_CHECKS) && (kind === "OBJECT" || !hasLinks)
    ? { kind, data: body as unknown as EntityCreation }
    : null;
}
