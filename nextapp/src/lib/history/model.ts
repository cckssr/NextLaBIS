import type { StoredComment } from "@/lib/comments/model";
import type { OpenbisEntityKind, PersonRef } from "@/lib/model/OpenBISModel";
import type {
  PropertyAssignment,
  RawPropertyScalar,
  RawPropertyValue,
} from "@/lib/properties/model";
import type { TextDiff } from "./textDiff";

/** openBIS keeps no history of spaces. */
export type HistoryKind = Exclude<OpenbisEntityKind, "SPACE">;

export const HISTORY_KINDS: readonly HistoryKind[] = [
  "PROJECT",
  "COLLECTION",
  "OBJECT",
  "DATASET",
];

export const hasHistory = (kind: OpenbisEntityKind): kind is HistoryKind =>
  kind !== "SPACE";

/** An entity another one was linked to. A permId is unique only within a kind. */
export interface LinkedEntity {
  kind: OpenbisEntityKind;
  permId: string;
}

/**
 * How an entity was linked to another one:
 *
 * - `place`: what it is in, one level above;
 * - `content`: objects or collections in it;
 * - `dataset`: datasets of an object or a collection;
 * - the others as openBIS names them.
 */
export type HistoryRelation =
  | "place"
  | "content"
  | "dataset"
  | "parent"
  | "child"
  | "container"
  | "component";

/**
 * A value or link, and how long it was there. openBIS keeps one entry for each,
 * also for the current ones.
 */
export type HistoryEntry = {
  /** In milliseconds. Everything saved at once has exactly the same time. */
  from: number;
  /** `null` while it is still there. */
  to: number | null;
  /** Who entered it. Nobody knows who removed it. */
  author: PersonRef | null;
} & (
  | {
      type: "value";
      code: string;
      /** A property with several values has an entry for each. */
      value: RawPropertyScalar | RawPropertyScalar[];
    }
  | { type: "link"; relation: HistoryRelation; entity: LinkedEntity }
);

/** The history of an entity as openBIS keeps it. */
export interface StoredHistory {
  kind: HistoryKind;
  permId: string;
  code: string;
  name: string | null;
  registrationDate: Date;
  registrator: PersonRef | null;
  /** Properties of its type; none for a project. */
  assignments: PropertyAssignment[];
  /** In any order. */
  entries: HistoryEntry[];
}

type LinkChange = {
  type: "links";
  relation: Exclude<HistoryRelation, "place">;
  added: LinkedEntity[];
  removed: LinkedEntity[];
};

/** `null` for a place the user cannot see. */
type MoveChange = {
  type: "move";
  from: LinkedEntity | null;
  to: LinkedEntity | null;
};

type PropertyChange = {
  type: "property";
  code: string;
  before: RawPropertyValue;
  after: RawPropertyValue;
};

/** One difference between the time before and after saving, as stored. */
export type StoredChange = PropertyChange | LinkChange | MoveChange;

/** Everything that was saved at once. */
export interface StoredSave {
  /** In milliseconds. */
  time: number;
  /** `null` if openBIS did not store who it was. */
  person: PersonRef | null;
  /** The entity was created with it. */
  isRegistration: boolean;
  changes: StoredChange[];
}

/** A list of links of which only the first are shown. */
export interface ShownLinks {
  entities: LinkedEntity[];
  /** How many there are in all. */
  count: number;
}

/** A difference in the form in which a user can read it. */
export type HistoryChange =
  | PropertyChange
  /** A long text: only what is different in it. */
  | { type: "text"; code: string; diff: TextDiff }
  /** A value that changed, but whose versions say nothing to a user. */
  | { type: "opaque"; code: string; reason: "formatting" | "spreadsheet" }
  | {
      type: "links";
      relation: LinkChange["relation"];
      added: ShownLinks;
      removed: ShownLinks;
    }
  | MoveChange
  | {
      type: "comments";
      added: StoredComment[];
      /** Only a form of the ELN that was open for long can remove some. */
      removedCount: number;
    };

export interface HistorySave extends Omit<StoredSave, "changes"> {
  changes: HistoryChange[];
}

/** One item of the timeline: one save, or several in a row. */
export interface HistoryItem extends HistorySave {
  /** Time of the first save; `time` is that of the last one. */
  since: number;
  /** How many saves there are. */
  saveCount: number;
  /** The single saves, newest first; empty if there is only one. */
  saves: HistorySave[];
}

export type HistoryCategory =
  "properties" | "relations" | "moves" | "contents" | "datasets" | "comments";

/** What the user wants to see of a history. */
export interface HistoryView {
  hidden: readonly HistoryCategory[];
  /** Code of the only property to show. */
  field: string | null;
  /** The only person to show, by user ID. */
  personId: string | null;
  /** How many items to show. */
  limit: number;
}

/** What the page of a history shows. */
export interface EntityHistory extends Pick<
  StoredHistory,
  "kind" | "permId" | "code" | "name" | "assignments"
> {
  /** Newest first. */
  items: HistoryItem[];
  /** Older items that `limit` leaves out. */
  olderCount: number;
  /**
   * How many saves changed something of a category, without the filters and
   * without the registration.
   */
  counts: Partial<Record<HistoryCategory, number>>;
  /** Properties that ever had a value, in the order of the form. */
  fields: { code: string; label: string }[];
  /** Everyone who saved something. */
  people: PersonRef[];
  /** Names of linked entities by `linkedKey`; those the user cannot see are missing. */
  names: Record<string, string>;
}

export const linkedKey = ({ kind, permId }: LinkedEntity) =>
  `${kind}:${permId}`;
