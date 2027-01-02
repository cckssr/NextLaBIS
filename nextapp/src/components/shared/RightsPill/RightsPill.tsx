import { Pill, Tooltip, VisuallyHidden } from "@mantine/core";

import { ROLE_LABELS, ROLE_RIGHTS } from "@/lib/access/access";
import type { OpenbisRole } from "@/lib/model/OpenBISModel";
import classes from "./RightsPill.module.css";

export interface RightsPillProps {
  role: OpenbisRole;
}

/** Look of each role. */
const CLASS_NAMES: Record<OpenbisRole, string> = {
  ADMIN: classes.admin,
  POWER_USER: classes.powerUser,
  USER: classes.user,
  OBSERVER: classes.observer,
  // Technical roles look like the role without rights to change anything.
  ETL_SERVER: classes.observer,
  DISABLED: classes.observer,
};

/**
 * A role, in a soft colour per role. A tooltip lists the
 * most important rights; screen readers read them after the name of the role.
 */
export function RightsPill({ role }: RightsPillProps) {
  const rights = ROLE_RIGHTS[role];
  return (
    <Tooltip label={rights} multiline w={260} withArrow>
      <Pill className={CLASS_NAMES[role]}>
        {ROLE_LABELS[role]}
        <VisuallyHidden>: {rights}</VisuallyHidden>
      </Pill>
    </Tooltip>
  );
}
