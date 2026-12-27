// Import styles of packages that you've installed.
// All packages except `@mantine/hooks` require styles imports
import "@mantine/core/styles.css";
import "@mantine/dates/styles.css";
import "@mantine/notifications/styles.css";
import "@mantine/tiptap/styles.css";
import { ThemeProvider } from "./styles/theme-provider.client";
import AppShellContent from "@/components/shell/AppShellContent.client";
import { getNavigationChildren } from "@/lib/navigation/getNavigationChildren";
import { getNavigationEntities } from "@/lib/navigation/getNavigationEntities";
import { getNavigationPath } from "@/lib/navigation/getNavigationPath";
import {
  HAS_TABS_COOKIE,
  NAVIGATION_OPEN_COOKIE,
  NAVIGATION_WIDTH_COOKIE,
  parseNavigationWidth,
} from "@/lib/navigation/navigationState";

import { ColorSchemeScript, mantineHtmlProps } from "@mantine/core";
import { Notifications } from "@mantine/notifications";
import { cookies } from "next/headers";

export const metadata = {
  title: { default: "NextLaBIS", template: "%s | NextLaBIS" },
  description: "A modern ELN/LIMS interface for OpenBIS",
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const cookieStore = await cookies();
  return (
    <html lang="en" {...mantineHtmlProps}>
      <head>
        <ColorSchemeScript />
      </head>
      <body>
        <ThemeProvider>
          <AppShellContent
            navigation={{
              loadChildren: getNavigationChildren,
              loadPath: getNavigationPath,
              loadEntities: getNavigationEntities,
              defaultOpen:
                cookieStore.get(NAVIGATION_OPEN_COOKIE)?.value === "true",
              defaultWidth: parseNavigationWidth(
                cookieStore.get(NAVIGATION_WIDTH_COOKIE)?.value,
              ),
              defaultHasTabs:
                cookieStore.get(HAS_TABS_COOKIE)?.value === "true",
            }}
          >
            {children}
          </AppShellContent>
          <Notifications />
        </ThemeProvider>
      </body>
    </html>
  );
}
