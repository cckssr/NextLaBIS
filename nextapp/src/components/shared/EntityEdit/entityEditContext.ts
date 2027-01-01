import {
  createContext,
  useContext,
  useEffect,
  useId,
  useRef,
  type RefObject,
} from "react";

import type { EntityPatch, EntitySaveResult } from "@/lib/entities/entityPatch";
import type { RelatedObject } from "@/lib/objects/model";

/**
 * Tells whether a crash would lose the changes. `pending`: they are stored in
 * a moment, or when the page is left.
 */
export type EntityEditBackup = "none" | "pending" | "kept" | "failed";

/** A field the bar can name and lead to. */
export interface EntityEditField {
  /** Unique on the page. */
  key: string;
  label: string;
  /** Has an unsaved change. */
  changed: boolean;
  /** Needs attention before the entity can be saved, and says so. */
  hasError: boolean;
}

/** Lets other parts add a parent, e.g. an object that a text links to. */
export interface ParentsEditor {
  /** permIds that cannot be added, e.g. because they are linked already. */
  excluded: ReadonlySet<string>;
  add: (object: RelatedObject) => void;
}

/** What a part reports to the page while the user edits. */
export interface EntityEditPartStatus {
  /**
   * Fields that are changed or need attention, in the order of the page. Keep
   * the reference stable.
   */
  fields: readonly EntityEditField[];
  /** The user has to decide something first, e.g. about a found draft. */
  locked: boolean;
  backup: EntityEditBackup;
  /** Still looks for changes of an earlier visit. @default false */
  loading?: boolean;
  /** Only from the part with the parents. Keep the reference stable. */
  parents?: ParentsEditor;
}

/** What the page asks of a part. */
export interface EntityEditPartActions {
  /** Validates. Returns the changes, or `null` after showing its errors. */
  prepare: () => EntityPatch | null;
  /**
   * Takes over the saved values, or shows the errors at their fields.
   * Returns the messages it has no field for.
   */
  applyResult: (result: EntitySaveResult) => string[];
  /** Goes back to the stored values. Returns a function that undoes it. */
  discard: () => () => void;
  /** Moves the focus into the part, after edit mode started. */
  focus: () => void;
  /** Focuses the first field with an error; `false` if there is none. */
  focusFirstError: () => boolean;
  /** Focuses one of the reported fields. */
  focusField: (key: string) => void;
}

export interface EntityEditPart extends EntityEditPartStatus {
  actions: RefObject<EntityEditPartActions>;
}

export interface EntityEditContextValue {
  mode: "view" | "edit";
  /** openBIS rejects every change of a frozen entity. */
  frozen: boolean;
  saving: boolean;
  /** A part waits for a decision of the user; editing cannot start. */
  locked: boolean;
  /** The page is loaded again after saving; editing starts afterwards. */
  reloading: boolean;
  /**
   * The user comes back to a tab with unsaved changes: a part takes them over
   * without asking.
   */
  resume: boolean;
  startEditing: () => void;
  /** `null` if the entity has no parents, or they cannot be changed. */
  parents: ParentsEditor | null;
  /** Gets the focus back when edit mode ends. */
  editButtonRef: RefObject<HTMLButtonElement | null>;
  reportPart: (id: string, part: EntityEditPart) => void;
  removePart: (id: string) => void;
}

export const EntityEditContext = createContext<EntityEditContextValue | null>(
  null,
);

/** The edit mode of the page. */
export function useEntityEdit(): EntityEditContextValue {
  const context = useContext(EntityEditContext);
  if (!context) throw new Error("Missing EntityEditProvider");
  return context;
}

/**
 * Makes the calling component an editable part of the page: it is saved and
 * discarded together with the other parts.
 */
export function useEntityEditPart(
  { fields, locked, backup, loading = false, parents }: EntityEditPartStatus,
  actions: EntityEditPartActions,
): EntityEditContextValue {
  const id = useId();
  const edit = useEntityEdit();
  const { reportPart, removePart } = edit;
  const actionsRef = useRef(actions);

  useEffect(() => {
    actionsRef.current = actions;
  });
  useEffect(() => {
    reportPart(id, {
      fields,
      locked,
      backup,
      loading,
      parents,
      actions: actionsRef,
    });
  }, [reportPart, id, fields, locked, backup, loading, parents]);
  useEffect(() => () => removePart(id), [removePart, id]);

  return edit;
}
