import type { StoredHistory } from "@/lib/history/model";
import type { OpenbisEntityKind } from "@/lib/model/OpenBISModel";
import { toEntries } from "@/lib/properties/listEntries";
import type {
  PropertyAssignment,
  RawPropertyValues,
} from "@/lib/properties/model";
import { formatCount } from "@/lib/utils/pluralize";
import { fetchHistory } from "./fetchHistory";
import { OpenbisError } from "./OpenbisError";
import type { OpenbisSession } from "./rpc";

export const HIDDEN_LINK_ERRORS = {
  hidden: (count: number) =>
    `This property also links to ${formatCount(count, "object")} hidden from you (no access, or in the trash). Saving would remove ${count === 1 ? "this link" : "these links"}.`,
  unknown:
    "openBIS cannot tell whether this property links to objects hidden from you. Saving could remove such links.",
} as const;

/**
 * Finds the changed properties that link to objects the user cannot see.
 *
 * openBIS leaves those objects out of a multi-value OBJECT property without a
 * word. Saving the list as the user sees it would remove the links for good.
 * The history still has them: a value that has not ended but is not in the
 * property. An object in the trash is there as well, though with a number
 * instead of its permId.
 *
 * @returns Errors by property code, or `null` if nothing is hidden
 */
export async function findHiddenLinks(
  session: OpenbisSession,
  kind: OpenbisEntityKind,
  permId: string,
  {
    assignments,
    values,
    changed,
  }: {
    assignments: readonly PropertyAssignment[];
    /** What openBIS shows the user now. */
    values: RawPropertyValues;
    changed: RawPropertyValues;
  },
): Promise<Record<string, string> | null> {
  const codes = assignments
    .map(({ propertyType }) => propertyType)
    .filter(({ dataType, multiValue }) => dataType === "OBJECT" && multiValue)
    .map(({ code }) => code)
    .filter((code) => code in changed);
  // A space has neither properties nor a history.
  if (codes.length === 0 || kind === "SPACE") return null;

  let history: StoredHistory | null;
  try {
    history = await fetchHistory(session, kind, permId);
  } catch (error) {
    // The history of some objects never loads.
    if (!(error instanceof OpenbisError) || error.category !== "server")
      throw error;
    return Object.fromEntries(
      codes.map((code) => [code, HIDDEN_LINK_ERRORS.unknown]),
    );
  }

  const errors: Record<string, string> = {};
  for (const code of codes) {
    const visible = new Set(toEntries(values[code]).map(String));
    const hidden = new Set(
      (history?.entries ?? []).flatMap((entry) =>
        entry.type === "value" && entry.code === code && entry.to === null
          ? toEntries(entry.value)
              .map(String)
              .filter((value) => !visible.has(value))
          : [],
      ),
    );
    if (hidden.size > 0) errors[code] = HIDDEN_LINK_ERRORS.hidden(hidden.size);
  }
  return Object.keys(errors).length > 0 ? errors : null;
}
