import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { NotConnected } from "@/components/shell/NotConnected.client";
import { getCurrentUser } from "@/lib/auth/getSession";
import { getOpenbisServer } from "@/lib/openbis/getOpenbisServer";

export const metadata: Metadata = { title: "Not connected yet" };

/** Shown by `proxy.ts` in place of a page that has only mock data. */
export default async function NotConnectedPage() {
  if (!getOpenbisServer()) notFound();
  // The layout is not rendered again when the user moves to another page.
  await getCurrentUser();
  return <NotConnected />;
}
