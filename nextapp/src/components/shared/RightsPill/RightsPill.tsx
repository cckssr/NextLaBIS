import { Pill } from "@mantine/core";

import type { OpenbisRole } from "@/lib/model/OpenBISModel";
import classes from "./RightsPill.module.css";

export interface RightsPillProps {
  role: OpenbisRole;
}

const ROLE_CLASS_NAME: Record<OpenbisRole, string> = {
  ADMIN: classes.admin,
  POWER_USER: classes.powerUser,
  USER: classes.user,
  OBSERVER: classes.observer,
  // Technical roles look like the role without rights to change anything.
  ETL_SERVER: classes.observer,
  DISABLED: classes.observer,
};

/** Role of the user in a space, in a stronger grey the more rights it has. */
export function RightsPill({ role }: RightsPillProps) {
  return (
    <Pill className={ROLE_CLASS_NAME[role]}>
      {role.replace("_", " ").toLowerCase()}
    </Pill>
  );
}
