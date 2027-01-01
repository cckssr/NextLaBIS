// Import styles of packages that you've installed.
// All packages except `@mantine/hooks` require styles imports
import "@mantine/core/styles.css";
import "@mantine/dates/styles.css";
import "@mantine/dropzone/styles.css";
import "@mantine/notifications/styles.css";
import "@mantine/tiptap/styles.css";
import { ThemeProvider } from "./styles/theme-provider.client";
import { createFontFaces } from "@/lib/branding/createFontFaces";
import { getBrandFiles } from "@/lib/branding/getBrandFiles";
import { getBrandTheme } from "@/lib/branding/getBrandTheme";
import { getAppConfig } from "@/lib/config/getAppConfig";

import { ColorSchemeScript, mantineHtmlProps } from "@mantine/core";
import { Notifications } from "@mantine/notifications";
import type { Metadata } from "next";

export async function generateMetadata(): Promise<Metadata> {
  const { title, description } = await getAppConfig();
  const { favicon } = await getBrandFiles();
  return {
    title: { default: title, template: `%s | ${title}` },
    applicationName: title,
    description,
    ...(favicon && { icons: { icon: favicon } }),
  };
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [brand, { fonts, stylesheet }] = await Promise.all([
    getBrandTheme(),
    getBrandFiles(),
  ]);
  return (
    <html lang="en" {...mantineHtmlProps}>
      <head>
        <ColorSchemeScript />
        {/* Fonts of the operator. */}
        {fonts.length > 0 && (
          <style
            dangerouslySetInnerHTML={{ __html: createFontFaces(fonts) }}
          />
        )}
      </head>
      <body>
        <ThemeProvider brand={brand}>
          {/* CSS of the operator, after the variables of the theme to win. */}
          {stylesheet && <link rel="stylesheet" href={stylesheet} />}
          {children}
          <Notifications />
        </ThemeProvider>
      </body>
    </html>
  );
}
