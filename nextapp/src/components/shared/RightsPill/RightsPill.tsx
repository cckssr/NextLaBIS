import { Pill } from "@mantine/core";
import styles from "./rightsPill.module.css";
import type { OpenbisRole } from "@/lib/model/OpenBISModel";

/**
 * Props for RightPill component.
 *
 * @param role - The openBIS role.
 */
interface RightsPillProps {
  role: OpenbisRole;
}

/**
 * Maps role types to CSS module class names.
 */
const ROLE_CLASS_NAME: Record<OpenbisRole, string> = {
  ADMIN: styles.admin,
  POWER_USER: styles.powerUser,
  USER: styles.user,
  OBSERVER: styles.observer,
  // Technical roles look like the role without rights to change anything.
  ETL_SERVER: styles.observer,
  DISABLED: styles.observer,
};

/**
 * Custom global RightPill component to display OpenBIS role rights in a pill style.
 * Supports different visual styles for each role type.
 */
export default function RightsPill({ role }: RightsPillProps) {
  return (
    <Pill className={ROLE_CLASS_NAME[role]}>
      {role.replace("_", " ").toLowerCase()}
    </Pill>
  );
}
