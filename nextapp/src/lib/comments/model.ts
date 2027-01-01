import type { ActionFailure } from "@/lib/entities/entityActions";
import type { OpenbisEntityKind, PersonRef } from "@/lib/model/OpenBISModel";

/** The entity kinds that can have comments: those with properties. */
export type CommentableKind = Extract<
  OpenbisEntityKind,
  "COLLECTION" | "OBJECT" | "DATASET"
>;

/** A comment as openBIS stores it. */
export interface StoredComment {
  /** `null` if the stored one is no date. */
  date: Date | null;
  /** `null` if the entry names nobody. */
  userId: string | null;
  /** Plain text, can have line breaks. */
  text: string;
}

/** A comment as pages show it. */
export interface EntityComment extends Omit<StoredComment, "userId"> {
  /** With a name if openBIS knows the user. */
  author: PersonRef | null;
}

/** The comments of an entity, oldest first. */
export type EntityComments =
  | { readable: true; comments: EntityComment[] }
  /** The stored value is not what the ELN writes; nothing may be added. */
  | { readable: false };

export type AddCommentResult =
  | {
      ok: true;
      /**
       * Of the entity, in milliseconds: a comment changes it, too. `null` if
       * openBIS did not say it after adding the comment.
       */
      modificationDate: number | null;
    }
  /** Why openBIS refused it, for the user. */
  | ActionFailure;

/** @throws If the server did not answer: the comment may have been added */
export type AddComment = (
  kind: CommentableKind,
  permId: string,
  text: string,
) => Promise<AddCommentResult>;
