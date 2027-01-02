import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { GroupPage } from "@/components/settings/GroupPage.client";
import { getServerAccess } from "@/lib/access/getAccess";

interface PageProps {
  params: Promise<{ groupCode: string }>;
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  return { title: decodeURIComponent((await params).groupCode) };
}

/** A group with its members and roles. */
export default async function SettingsGroupPage({ params }: PageProps) {
  const groupCode = decodeURIComponent((await params).groupCode);
  const access = await getServerAccess();
  const group = access.groups?.find(({ code }) => code === groupCode);
  if (!group) notFound();
  return <GroupPage group={group} access={access} />;
}
