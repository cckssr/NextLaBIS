import { runAsUser } from "@/lib/auth/getSession";
import { getOpenbisServer } from "@/lib/openbis/getOpenbisServer";
import { fetchVocabulary } from "@/lib/openbis/vocabularies";
import { getVocabularyMock } from "./mockProvider";
import type { VocabularyDetails } from "./vocabulary";

/** Get a vocabulary with its terms and where it is used, or `null`. */
export const getVocabulary = async (
  code: string,
): Promise<VocabularyDetails | null> =>
  getOpenbisServer()
    ? runAsUser((session) => fetchVocabulary(session, code))
    : getVocabularyMock(code);
