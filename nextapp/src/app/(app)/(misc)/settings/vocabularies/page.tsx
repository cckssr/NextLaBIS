import type { Metadata } from "next";

import { VocabularyList } from "@/components/settings/VocabularyList.client";
import { getCanManageTypes } from "@/lib/masterdata/getCanManageTypes";
import { getVocabularies } from "@/lib/masterdata/getVocabularies";

export const metadata: Metadata = { title: "Vocabularies" };

/** All vocabularies of the server. */
export default async function VocabulariesPage() {
  const [vocabularies, canManage] = await Promise.all([
    getVocabularies(),
    getCanManageTypes(),
  ]);
  return <VocabularyList vocabularies={vocabularies} canManage={canManage} />;
}
