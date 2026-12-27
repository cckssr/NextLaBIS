import { cookies } from "next/headers";

import AppShellContent from "@/components/shell/AppShellContent.client";
import { getCurrentUser } from "@/lib/auth/getSession";
import { getAppConfig } from "@/lib/config/getAppConfig";
import { getNavigationChildren } from "@/lib/navigation/getNavigationChildren";
import { getNavigationEntities } from "@/lib/navigation/getNavigationEntities";
import { getNavigationPath } from "@/lib/navigation/getNavigationPath";
import {
  HAS_TABS_COOKIE,
  NAVIGATION_OPEN_COOKIE,
  NAVIGATION_WIDTH_COOKIE,
  parseNavigationWidth,
} from "@/lib/navigation/navigationState";
import { getOpenbisServer } from "@/lib/openbis/getOpenbisServer";

/** The app shell around every page except the login. */
export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const isOpenbis = getOpenbisServer() !== null;
  const user = isOpenbis ? await getCurrentUser() : undefined;
  const { title } = await getAppConfig();
  const cookieStore = await cookies();
  return (
    <AppShellContent
      title={title}
      user={user}
      navigation={{
        loadChildren: getNavigationChildren,
        loadPath: getNavigationPath,
        loadEntities: getNavigationEntities,
        // The tree has only mock data so far.
        isConnected: !isOpenbis,
        defaultOpen: cookieStore.get(NAVIGATION_OPEN_COOKIE)?.value === "true",
        defaultWidth: parseNavigationWidth(
          cookieStore.get(NAVIGATION_WIDTH_COOKIE)?.value,
        ),
        defaultHasTabs: cookieStore.get(HAS_TABS_COOKIE)?.value === "true",
      }}
    >
      {children}
    </AppShellContent>
  );
}
