import { cookies } from "next/headers";

import { RichTextNavigationProvider } from "@/components/shared/RichText/RichTextNavigationProvider.client";
import AppShellContent from "@/components/shell/AppShellContent.client";
import { getCurrentUser } from "@/lib/auth/getSession";
import { getAppConfig } from "@/lib/config/getAppConfig";
import { APP_VERSION } from "@/lib/config/version";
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
  const server = getOpenbisServer();
  const user = server ? await getCurrentUser() : undefined;
  const { title } = await getAppConfig();
  const cookieStore = await cookies();
  return (
    <AppShellContent
      title={title}
      user={user}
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
