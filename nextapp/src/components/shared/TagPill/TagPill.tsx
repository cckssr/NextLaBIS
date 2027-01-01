import { Pill } from "@mantine/core";
import Link from "next/link";

import classes from "./TagPill.module.css";

export interface TagPillProps {
  label: string;
  /** Where a click leads, e.g. to everything with this tag. */
  href?: string;
}

/** One tag of an entity. */
export function TagPill({ label, href }: TagPillProps) {
  const pill = <Pill className={classes.tagPill}>{label}</Pill>;
  if (!href) return pill;
  return (
    <Link href={href} prefetch={false} className={classes.link}>
      {pill}
    </Link>
  );
}
