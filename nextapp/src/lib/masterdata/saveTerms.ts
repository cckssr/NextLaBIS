import { runInSession } from "@/lib/auth/getSession";
import { getOpenbisServer } from "@/lib/openbis/getOpenbisServer";
import { sendTerms } from "@/lib/openbis/vocabularies";
import { saveTermsMock } from "./mockProvider";
import { findTermErrors, type SaveTerms } from "./vocabulary";

/**
 * Save the terms of a vocabulary with their order, all or nothing. A removed
 * term that entities have comes back as a question for its replacement.
 * Without an openBIS server, it lasts until the server restarts.
 *
 * @throws OpenbisError `session` or `server`
 */
export const saveTerms: SaveTerms = async (vocabularyCode, patch) => {
  const wrong = findTermErrors(patch.terms).findIndex(
    (errors) => Object.keys(errors).length > 0,
  );
  if (wrong !== -1)
    return {
      ok: false,
      fieldErrors: { [patch.terms[wrong].code]: "openBIS would refuse this" },
    };
  return getOpenbisServer()
    ? runInSession((session) => sendTerms(session, vocabularyCode, patch))
    : saveTermsMock(vocabularyCode, patch);
};
