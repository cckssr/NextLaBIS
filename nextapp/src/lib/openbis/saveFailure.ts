import type { EntitySaveResult } from "@/lib/entities/entityPatch";
import type { RawPropertyValues } from "@/lib/properties/model";
import { OpenbisError } from "./OpenbisError";

type SaveFailure = Extract<EntitySaveResult, { ok: false }>;

/**
 * The property an error is about. openBIS often names only the value; if
 * exactly one of the changed properties has it, that is the one.
 */
function findProperty(
  { message, propertyCode }: OpenbisError,
  changed: RawPropertyValues,
): string | undefined {
  const codes = Object.keys(changed);
  if (propertyCode !== undefined)
    // Some texts leave out the `$` that internal codes have on 20.10, others
    // put the type before the code.
    return (
      codes.find((code) => code.toUpperCase() === propertyCode) ??
      codes.find((code) => code.toUpperCase() === `$${propertyCode}`) ??
      codes.find((code) => propertyCode.endsWith(`.${code.toUpperCase()}`)) ??
      propertyCode
    );
  const text = message.toLowerCase();
  const matches = codes.filter((code) =>
    [changed[code]].flat(2).some((value) => {
      if (value === null || value === undefined || value === "") return false;
      const quoted = String(value).toLowerCase();
      return (
        text.includes(`'${quoted}'`) ||
        text.includes(`(value:  ${quoted})`) ||
        text === `unknown sample: ${quoted}`
      );
    }),
  );
  return matches.length === 1 ? matches[0] : undefined;
}

/** What the user reads, without the inner life of openBIS. */
function toText({ category, message }: OpenbisError): string {
  if (category === "permission")
    return "You do not have the right to make this change.";
  if (category === "notFound")
    return "This no longer exists in openBIS, or you may not see it.";

  const frozen = /because (?:data set|\w+) (.+?) is frozen/s.exec(message);
  if (frozen) return `Not possible, because ${frozen[1]} is frozen in openBIS.`;
  const circular = /^Circular dependency found: (.+)$/s.exec(message);
  if (circular)
    return `Not possible: ${circular[1]} would descend from itself.`;
  if (/^Insert\/Update of object failed because .* not unique/s.test(message))
    return "Another object has this value already, and it has to be unique.";
  const taken =
    /^Insert\/Update of sample \(code: (.+?)\) failed because/s.exec(message);
  if (taken) return `The code ${taken[1]} is taken there already.`;
  if (
    /^(Space|Project|Experiment) already exists in the database/.test(message)
  )
    return "The code is taken there already.";
  // What is in the trash counts as well, but not every text says so.
  if (
    /^(Project|Space) '[^']*' (is being used|can not be deleted)/.test(message)
  )
    return "It is not empty. Delete what is in it first, also from the trash.";
  if (/^Value of mandatory property /.test(message)) return "Required";
  if (/is not matching defined pattern/s.test(message))
    return "The value does not have the form this property requires.";
  return message
    .replace(/^Validation of [\w ]+? .*? failed\. /s, "")
    .replace(/\n\s*(Where|Detail): .*$/s, "")
    .trim();
}

/**
 * What the user can do about an update that openBIS refused.
 *
 * @param changed The changed properties, to find the one an error is about
 * @throws The error itself if the user can do nothing about it: the session
 *   has ended, or openBIS failed
 */
export function toSaveFailure(
  error: unknown,
  changed: RawPropertyValues,
): SaveFailure {
  if (
    !(error instanceof OpenbisError) ||
    error.category === "session" ||
    error.category === "server"
  )
    throw error;
  const text = toText(error);
  const code =
    error.category === "permission" ? undefined : findProperty(error, changed);
  return code === undefined
    ? { ok: false, formError: text }
    : { ok: false, propertyErrors: { [code]: text } };
}
