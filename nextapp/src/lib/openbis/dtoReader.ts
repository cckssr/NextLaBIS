import type { Ref } from "./dto";

/** Resolves the references within one answer of openBIS. */
export interface DtoReader {
  /** The DTO itself, also where openBIS wrote only its number. */
  read<T extends object>(ref: Ref<T>): T;
}

/**
 * openBIS writes a DTO once per answer, and only its `@id` where it occurs
 * again, e.g. the same registrator of many objects. A plain number looks the
 * same, so only the type of a field (`Ref`) tells which numbers to resolve.
 */
export function createDtoReader(result: unknown): DtoReader {
  const byId = new Map<number, object>();
  const collect = (value: unknown) => {
    if (typeof value !== "object" || value === null) return;
    if ("@id" in value && typeof value["@id"] === "number")
      byId.set(value["@id"], value);
    Object.values(value).forEach(collect);
  };
  collect(result);

  return {
    read<T extends object>(ref: Ref<T>): T {
      if (typeof ref !== "number") return ref;
      const dto = byId.get(ref);
      if (!dto) throw new Error(`openBIS answer has no DTO with @id ${ref}`);
      return dto as T;
    },
  };
}
