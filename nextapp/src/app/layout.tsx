// Import styles of packages that you've installed.
// All packages except `@mantine/hooks` require styles imports
import "@mantine/core/styles.css";
import "@mantine/dates/styles.css";
import "@mantine/notifications/styles.css";
import "@mantine/tiptap/styles.css";
import { ThemeProvider } from "./styles/theme-provider.client";
import { getBrandTheme } from "@/lib/branding/getBrandTheme";
import { getAppConfig } from "@/lib/config/getAppConfig";

import { ColorSchemeScript, mantineHtmlProps } from "@mantine/core";
import { Notifications } from "@mantine/notifications";
import type { Metadata } from "next";

export async function generateMetadata(): Promise<Metadata> {
  const { title, description } = await getAppConfig();
  return {
    title: { default: title, template: `%s | ${title}` },
    applicationName: title,
    description,
  };
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const brand = await getBrandTheme();
  return (
    <html lang="en" {...mantineHtmlProps}>
      <head>
        <ColorSchemeScript />
      </head>
      <body>
        <ThemeProvider brand={brand}>
          {children}
          <Notifications />
        </ThemeProvider>
      </body>
    </html>
  );
}
