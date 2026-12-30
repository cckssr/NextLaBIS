import type { StoredHistory } from "@/lib/history/model";
import type { OpenbisEntityKind, PersonRef } from "@/lib/model/OpenBISModel";
import { toEntries } from "@/lib/properties/listEntries";
import type {
  PropertyAssignment,
  RawPropertyValues,
} from "@/lib/properties/model";
import { formatUserName } from "@/lib/utils/userFunctions";
import { fetchHistory } from "./fetchHistory";
import { OpenbisError } from "./OpenbisError";
import type { OpenbisSession } from "./rpc";

/** A current link to an object that openBIS does not show to the user. */
export interface HiddenLink {
  /**
   * The permId of the object. In the trash it has only a number in the
   * history, from which nobody can tell which object it was.
   */
  reference: string;
  /** When it was linked, in milliseconds, and by whom. */
  from: number;
  author: PersonRef | null;
}

/** Most links that the error names. */
const MAX_NAMED = 3;

/** Says as much as openBIS tells, so that the user can ask the right person. */
function describe({ reference, from, author }: HiddenLink): string {
  if (!/^\d+$/.test(reference)) return `${reference} (no access)`;
  const date = new Date(from).toISOString().slice(0, 10);
  const by = author ? ` by ${formatUserName(author)}` : "";
  return `an object in the trash (linked on ${date}${by})`;
}

export const HIDDEN_LINK_ERRORS = {
  hidden: (links: readonly HiddenLink[]) => {
    const named = links.slice(0, MAX_NAMED).map(describe);
    const more = links.length - named.length;
    const what =
      links.length === 1 ? "the link to an object" : "the links to objects";
    return `Not possible, because saving would remove ${what} hidden from you: ${named.join(", ")}${more > 0 ? `, and ${more} more` : ""}.`;
  },
  unknown:
    "openBIS cannot tell whether this property links to objects hidden from you. Saving could remove such links.",
} as const;

/**
 * Finds the changed properties that link to objects the user cannot see.
 *
 * openBIS leaves those objects out of an OBJECT property without a word: a list
 * is shorter, and a single value looks unset. Saving what the user then enters
 * would remove the links for good. The history still has them: a value that has
 * not ended but is not in the property. An object in the trash is there as
 * well, though with a number instead of its permId. One deleted for good is
 * not, because openBIS ends its value.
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
    .filter(
      ({ code, dataType, multiValue }) =>
        dataType === "OBJECT" &&
        code in changed &&
        // A single value that the user sees hides no other.
        (multiValue || toEntries(values[code]).length === 0),
    )
    .map(({ code }) => code);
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
    const hidden = new Map<string, HiddenLink>();
    for (const entry of history?.entries ?? []) {
      if (entry.type !== "value" || entry.code !== code || entry.to !== null)
        continue;
      const { from, author } = entry;
      for (const reference of toEntries(entry.value).map(String))
        if (!visible.has(reference))
          hidden.set(reference, { reference, from, author });
    }
    if (hidden.size > 0)
      errors[code] = HIDDEN_LINK_ERRORS.hidden([...hidden.values()]);
  }
  return Object.keys(errors).length > 0 ? errors : null;
}
