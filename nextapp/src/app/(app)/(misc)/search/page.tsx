import type { Metadata } from "next";

import { SearchPage } from "@/components/search/SearchPage.client";
import { getSearchPage } from "@/lib/search/getSearchPage";
import { parseSearchQuery } from "@/lib/search/searchQuery";

export interface PageProps {
  /** See `searchHref`. */
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

/** The text is in the title, to tell several searches in the history apart. */
export async function generateMetadata({
  searchParams,
}: PageProps): Promise<Metadata> {
  const { text } = parseSearchQuery(await searchParams);
  return { title: text ? `${text} – Search` : "Search" };
}

export default async function Page({ searchParams }: PageProps) {
  const query = parseSearchQuery(await searchParams);
  return <SearchPage query={query} result={await getSearchPage(query)} />;
}
