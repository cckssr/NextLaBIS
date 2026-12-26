/** What kind of error it is; the UI reacts to this, not to the text (decision 17). */
export type OpenbisErrorCategory =
  "validation" | "permission" | "notFound" | "conflict" | "session" | "server";

/** A failed openBIS call. */
export class OpenbisError extends Error {
  readonly category: OpenbisErrorCategory;
  /** Code of the property a validation error names. */
  readonly propertyCode?: string;

  /**
   * @param message Text of the server. It can contain internal details: show
   *   it only for validation, notFound, and conflict errors.
   */
  constructor(
    category: OpenbisErrorCategory,
    message: string,
    options?: ErrorOptions & { propertyCode?: string },
  ) {
    super(message, options);
    this.name = "OpenbisError";
    this.category = category;
    this.propertyCode = options?.propertyCode;
  }
}
