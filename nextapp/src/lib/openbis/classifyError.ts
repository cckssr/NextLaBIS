import { OpenbisError, type OpenbisErrorCategory } from "./OpenbisError";

/** The `error` of a JSON-RPC answer. Its `code` is always 0. */
export interface RpcErrorDto {
  message: string | null;
  data?: { exceptionTypeName?: string } | null;
}

/**
 * Texts of openBIS 20.10 and 7. They repeat what the user entered, so each
 * pattern starts at the beginning of the text; a value such as "is frozen"
 * must not decide the category. The flag `s` is for values with line breaks.
 */
const PATTERNS: [OpenbisErrorCategory, RegExp][] = [
  ["permission", /^Access denied to object with /s],
  ["permission", /^Authorization failure/s],
  ["notFound", /^Object with \w+ = \[.*\] has not been found\./s],
  ["notFound", /^Unknown sample:/s],
  [
    "conflict",
    /^ERROR: Operation [A-Z ]+ is not allowed because \w+ .* is frozen/s,
  ],
  [
    "conflict",
    /^Insert\/Update of object failed because property contains value that is not unique/s,
  ],
  ["conflict", /^ERROR: duplicate key value violates unique constraint/s],
  [
    "conflict",
    /^Insert\/Update of sample \(code: .*\) failed because sample with the same code already exists/s,
  ],
  [
    "conflict",
    /^(Space|Project|Experiment) already exists in the database and needs to be unique/s,
  ],
  ["validation", /^Following persons unknown by the authentication service/s],
  ["conflict", /^User with User Id \[.*\] already exists/s],
  ["conflict", /^(Role assignment|Authorization group) already exists in /is],
  // An administrator cannot lock themselves out.
  ["conflict", /^For safety reason you cannot give away your own omnipotence/s],
  ["conflict", /^You can ?not (deactivate yourself|remove your own user)/s],
  ["conflict", /^Circular dependency found: /s],
  ["conflict", /^(Project|Space) '[^']*' is being used\./s],
  ["conflict", /^Project '[^']*' can not be deleted because /s],
  ["conflict", /^Can not remove property type /s],
  ["conflict", /^Cannot change assignment to mandatory\. /s],
  ["conflict", /^Existing property '.*' does not match the new pattern!/s],
  ["validation", /^Wrong (range|value) format: /s],
  // What Java says about a regular expression, e.g. "Unclosed group near index 3".
  ["validation", /^[A-Z][^\n]*? near index \d+\n/s],
  ["permission", /^(Internal property|Property) assignments? .*system user/s],
  ["validation", /^(Integer|Double|Date) value '.*' has improper format\./s],
  ["validation", /^Wrong date format: /s],
  ["validation", /^Array value '.*' is not valid\./s],
  [
    "validation",
    /^Vocabulary value '.*' (of property '[^']+' )?is not valid\./s,
  ],
  [
    "validation",
    /^Hyperlink '.*' should start with one of the following protocols/s,
  ],
  [
    "validation",
    /^Insert\/Update failed - Value: '.*' is not matching defined pattern/s,
  ],
  ["validation", /^The code '.*' contains illegal characters/s],
  ["validation", /^Value of mandatory property '[^']+' not specified/s],
  ["validation", /^Provided value:\s.*\sisn't a well formed XML document/s],
  ["validation", /^Provided value doesn't validate against schema/s],
  ["validation", /^ERROR: invalid input syntax for type json/s],
  // The script of a type that checks its entities.
  ["validation", /^Validation of [\w ]+ .* failed\. /s],
];

/** The property a text names. Most texts name none, more of them on 20.10. */
const PROPERTY_PATTERNS = [
  /^Vocabulary value '.*' of property '([^']+)' is not valid\./s,
  /^Value of mandatory property '([^']+)' not specified/,
  // This text has the code in lower case.
  /^Provided value doesn't validate against schema of property type '([^']+)'/,
];

/** openBIS repeats the session token in its texts; it must not get into a log. */
export const withoutSessionToken = (text: string) =>
  text.replace(/[\w.@-]+-\d{12,}x[0-9a-f]{16,}/gi, "…");

/** Turns the error of an answer into one the UI can react to. */
export function classifyError(error: RpcErrorDto): OpenbisError {
  const message = withoutSessionToken(
    (error.message ?? "openBIS sent an error without a text")
      // 20.10 adds internal details, which contain the values of the entity.
      .replace(/ \(Context: \[.*$/s, ""),
  ).trim();
  if (error.data?.exceptionTypeName?.endsWith(".InvalidSessionException"))
    return new OpenbisError("session", message);
  const [category] = PATTERNS.find(([, pattern]) => pattern.test(message)) ?? [
    "server" as const,
  ];
  const propertyCode = PROPERTY_PATTERNS.map((p) => p.exec(message)?.[1])
    .find((code) => code !== undefined)
    ?.toUpperCase();
  return new OpenbisError(category, message, { propertyCode });
}
