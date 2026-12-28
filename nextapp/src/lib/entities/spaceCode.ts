import type { EntityRef, OpenbisEntity } from "@/lib/model/OpenBISModel";

/** `/SPACE/PROJECT/CODE`; the identifier of a shared object is only `/CODE`. */
function spaceOfPath(identifier: string | undefined): string | null {
  const [space, ...below] = identifier?.split("/").slice(1) ?? [];
  return below.length > 0 ? space : null;
}

/** An identifier always starts with the space, also after a move. */
const spaceOfRef = (ref: EntityRef | null | undefined) =>
  spaceOfPath(ref?.identifier);

/** Code of the space an entity is in; `null` for shared objects. */
export function getSpaceCode(entity: OpenbisEntity): string | null {
  switch (entity.kind) {
    case "SPACE":
      return entity.code;
    case "DATASET":
      // openBIS lets a dataset belong to either of them, or to both.
      return spaceOfRef(entity.collection) ?? spaceOfRef(entity.object);
    default:
      return spaceOfPath(entity.identifier);
  }
}
