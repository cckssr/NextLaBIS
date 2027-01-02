import { cookies } from "next/headers";

import { RichTextNavigationProvider } from "@/components/shared/RichText/RichTextNavigationProvider.client";
import AppShellContent from "@/components/shell/AppShellContent.client";
import { getCurrentUser } from "@/lib/auth/getSession";
import { getBrandFiles } from "@/lib/branding/getBrandFiles";
import { getNotice } from "@/lib/branding/getNotice";
import { getAppConfig } from "@/lib/config/getAppConfig";
import { APP_VERSION } from "@/lib/config/version";
import {
  HAS_TABS_COOKIE,
  NAVIGATION_OPEN_COOKIE,
  NAVIGATION_WIDTH_COOKIE,
  parseNavigationWidth,
} from "@/lib/navigation/navigationState";
import { getCanManageTypes } from "@/lib/masterdata/getCanManageTypes";
import { getOpenbisServer } from "@/lib/openbis/getOpenbisServer";

/** The app shell around every page except the login. */
export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const server = getOpenbisServer();
  const user = server ? await getCurrentUser() : undefined;
  // Only adds entries to menus: no reason to fail.
  const isAdministrator =
    (!server || user !== undefined) &&
    (await getCanManageTypes().catch(() => false));
  const { title, links } = await getAppConfig();
  const { logo } = await getBrandFiles();
  const notice = await getNotice();
  const cookieStore = await cookies();
  return (
    <AppShellContent
      title={title}
      logo={logo}
      notice={notice}
      links={links}
      user={user}
      isAdministrator={isAdministrator}
      version={APP_VERSION}
      navigation={{
        defaultOpen: cookieStore.get(NAVIGATION_OPEN_COOKIE)?.value === "true",
        defaultWidth: parseNavigationWidth(
          cookieStore.get(NAVIGATION_WIDTH_COOKIE)?.value,
        ),
        defaultHasTabs: cookieStore.get(HAS_TABS_COOKIE)?.value === "true",
      }}
    >
      <RichTextNavigationProvider
        openbisOrigin={server ? new URL(server.baseUrl).origin : undefined}
      >
        {children}
      </RichTextNavigationProvider>
    </AppShellContent>
  );
}
