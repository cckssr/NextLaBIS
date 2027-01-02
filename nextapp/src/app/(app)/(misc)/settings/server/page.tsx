import type { Metadata } from "next";

import { ServerInfoPage } from "@/components/settings/ServerInfoPage.server";
import { getServerInfo } from "@/lib/settings/getServerInfo";

export const metadata: Metadata = { title: "About this server" };

/** Versions and configuration, e.g. for a question to the support. */
export default async function Page() {
  return <ServerInfoPage {...await getServerInfo()} />;
}
