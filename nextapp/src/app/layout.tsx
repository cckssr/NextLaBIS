// Import styles of packages that you've installed.
// All packages except `@mantine/hooks` require styles imports
import "@mantine/core/styles.css";
import "@mantine/dates/styles.css";
import "@mantine/notifications/styles.css";
import { ThemeProvider } from "./styles/theme-provider.client";
import AppShellLayout from "@/components/shell/AppShellLayout.server";
import { getNavigationChildren } from "@/lib/navigation/getNavigationChildren";
import { getNavigationPath } from "@/lib/navigation/getNavigationPath";

import { ColorSchemeScript, mantineHtmlProps } from "@mantine/core";
import { Notifications } from "@mantine/notifications";

export const metadata = {
  title: { default: "NextLaBIS", template: "%s | NextLaBIS" },
  description: "A modern ELN/LIMS interface for OpenBIS",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" {...mantineHtmlProps}>
      <head>
        <ColorSchemeScript />
      </head>
      <body>
        <ThemeProvider>
          <AppShellLayout
            navigation={{
              loadChildren: getNavigationChildren,
              loadPath: getNavigationPath,
            }}
          >
            {children}
          </AppShellLayout>
          <Notifications />
        </ThemeProvider>
      </body>
    </html>
  );
}
