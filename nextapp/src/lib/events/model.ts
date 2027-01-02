import type { PersonRef } from "@/lib/model/OpenBISModel";
import type { EventLogQuery } from "./eventLog";

/** openBIS also knows `MOVEMENT`, but records none: moves are only in the history. */
export type EventAction = "DELETION" | "FREEZING" | "MOVEMENT";

/** A property or a link that something had when it was deleted. */
export interface EventDetail {
  label: string;
  value: string;
}

/** Something that cannot be undone, as the server recorded it. */
export interface LoggedEvent {
  id: string;
  action: EventAction;
  /** What it was, e.g. "Object". */
  kindLabel: string;
  code: string;
  /** Only of what has one besides its code. */
  permId?: string;
  /** Code of its type, if the type still exists. */
  typeCode?: string;
  /** Where it was: path of the project, or of the space; empty outside of them. */
  place: string;
  /** Of a deletion. */
  reason?: string;
  /** What else was frozen with it, e.g. "children". */
  frozenParts?: string[];
  /** When and by whom; `undefined` if the user is not known. */
  date: Date;
  user?: PersonRef;
  /** User ID of who had created it. */
  creator?: string;
  creationDate?: Date;
  /** What it held at the end. */
  details: readonly EventDetail[];
}

export interface EventLogPageData {
  query: EventLogQuery;
  events: LoggedEvent[];
  /** Number of events on all pages. */
  total: number;
}
