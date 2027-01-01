import { Pill, Tooltip, VisuallyHidden } from "@mantine/core";

import type { OpenbisRole } from "@/lib/model/OpenBISModel";
import classes from "./RightsPill.module.css";

export interface RightsPillProps {
  role: OpenbisRole;
}

/**
 * Look and most important rights of each role, from the
 * [openBIS documentation](https://openbis.readthedocs.io/en/7.x/user-documentation/general-admin-users/admins-documentation/user-registration.html).
 */
const ROLES: Record<OpenbisRole, { className: string; rights: string }> = {
  ADMIN: {
    className: classes.admin,
    rights:
      "Can do everything in the space, including deleting and assigning roles.",
  },
  POWER_USER: {
    className: classes.powerUser,
    rights:
      "Can do what a user can, create projects, and delete projects, collections, objects, and datasets.",
  },
  USER: {
    className: classes.user,
    rights:
      "Can view everything, create and edit collections and objects, and edit projects. Cannot delete.",
  },
  OBSERVER: {
    className: classes.observer,
    rights:
      "Can view everything and download datasets. Cannot change anything.",
  },
  // Technical roles look like the role without rights to change anything.
  ETL_SERVER: {
    className: classes.observer,
    rights: "Technical role of data stores.",
  },
  DISABLED: { className: classes.observer, rights: "No access." },
};

/**
 * Role of the user in a space, in a soft colour per role. A tooltip lists the
 * most important rights; screen readers read them after the name of the role.
 */
export function RightsPill({ role }: RightsPillProps) {
  const { className, rights } = ROLES[role];
  return (
    <Tooltip label={rights} multiline w={260} withArrow>
      <Pill className={className}>
        {role.replace("_", " ").toLowerCase()}
        <VisuallyHidden>: {rights}</VisuallyHidden>
      </Pill>
    </Tooltip>
  );
}
