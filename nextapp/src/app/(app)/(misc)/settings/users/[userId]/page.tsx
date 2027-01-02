import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { UserPage } from "@/components/settings/UserPage.client";
import { getServerAccess } from "@/lib/access/getAccess";

interface PageProps {
  params: Promise<{ userId: string }>;
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  return { title: decodeURIComponent((await params).userId) };
}

/** A user with groups and roles. */
export default async function SettingsUserPage({ params }: PageProps) {
  const userId = decodeURIComponent((await params).userId);
  const access = await getServerAccess();
  const user = access.users.find((entry) => entry.userId === userId);
  if (!user) notFound();
  return <UserPage user={user} access={access} />;
}
