import { Pill } from "@mantine/core";
import classes from "./TagPill.module.css";

export interface TagPillProps {
  label: string;
}

/** One tag of an entity. */
export function TagPill({ label }: TagPillProps) {
  return <Pill className={classes.tagPill}>{label}</Pill>;
}
