import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { VocabularyPage } from "@/components/settings/VocabularyPage.client";
import { getCanManageTypes } from "@/lib/masterdata/getCanManageTypes";
import { getVocabulary } from "@/lib/masterdata/getVocabulary";

export interface VocabularyPageRouteProps {
  params: Promise<{ vocabularyCode: string }>;
}

export async function generateMetadata({
  params,
}: VocabularyPageRouteProps): Promise<Metadata> {
  return { title: decodeURIComponent((await params).vocabularyCode) };
}

/** A vocabulary with its terms, and where it is used. */
export default async function Page({ params }: VocabularyPageRouteProps) {
  const { vocabularyCode } = await params;
  const [vocabulary, canEdit] = await Promise.all([
    getVocabulary(decodeURIComponent(vocabularyCode)),
    getCanManageTypes(),
  ]);
  if (!vocabulary) notFound();
  return <VocabularyPage vocabulary={vocabulary} canEdit={canEdit} />;
}
