import type { OpenbisEntityKind } from "@/lib/model/OpenBISModel";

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
