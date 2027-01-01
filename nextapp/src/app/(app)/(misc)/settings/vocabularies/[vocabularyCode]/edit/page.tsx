import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { TermEditor } from "@/components/settings/TermEditor.client";
import { getCanManageTypes } from "@/lib/masterdata/getCanManageTypes";
import { getVocabulary } from "@/lib/masterdata/getVocabulary";
import { vocabularyHref } from "@/lib/masterdata/typeHref";

export interface EditTermsPageProps {
  params: Promise<{ vocabularyCode: string }>;
}

export async function generateMetadata({
  params,
}: EditTermsPageProps): Promise<Metadata> {
  return {
    title: `Edit terms of ${decodeURIComponent((await params).vocabularyCode)}`,
  };
}

/** The terms, to edit. Who may not do that gets the vocabulary itself. */
export default async function Page({ params }: EditTermsPageProps) {
  const { vocabularyCode } = await params;
  const [vocabulary, canManage] = await Promise.all([
    getVocabulary(decodeURIComponent(vocabularyCode)),
    getCanManageTypes(),
  ]);
  if (!vocabulary) notFound();
  if (!canManage) redirect(vocabularyHref(vocabulary.code));
  return <TermEditor vocabulary={vocabulary} />;
}
