import type { WithName } from "@/lib/entities/model";
import type { EntityRef, OpenbisEntityKind } from "@/lib/model/OpenBISModel";
import { entityHref } from "@/lib/utils/entityHref";

/**
 * One level of the Space → Project → Collection → Object → Dataset trail.
 */
export interface Crumb {
  kind: OpenbisEntityKind;
  /** Space code for a space, permId for every other kind. */
  id: string;
  /** Text shown in the trail: the name, or the code without one. */
  label: string;
  code: string;
  /** Route of the entity page, e.g. `/project/<permId>`. */
  href: string;
}

export const toCrumb = ({
  kind,
  permId,
  code,
  name,
}: WithName<EntityRef>): Crumb => ({
  kind,
  id: permId,
  label: name ?? code,
  code,
  href: entityHref(kind, permId),
});
