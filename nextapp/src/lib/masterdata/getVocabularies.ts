import { runAsUser } from "@/lib/auth/getSession";
import { getOpenbisServer } from "@/lib/openbis/getOpenbisServer";
import { fetchVocabularyList } from "@/lib/openbis/vocabularies";
import { getVocabulariesMock } from "./mockProvider";
import type { VocabularySummary } from "./vocabulary";

/** Get all vocabularies of the server, sorted by code. */
export const getVocabularies = async (): Promise<VocabularySummary[]> =>
  getOpenbisServer() ? runAsUser(fetchVocabularyList) : getVocabulariesMock();
