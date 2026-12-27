"use client";

import "@mantine/core/styles.css";

import { mantineHtmlProps } from "@mantine/core";

import type { PageErrorProps } from "@/components/shell/PageError.client";
import RootErrorPage from "./error";
import { ThemeProvider } from "./styles/theme-provider.client";

/** The root layout failed, so this page takes its place, with its own `<html>`. */
export default function GlobalErrorPage(props: PageErrorProps) {
  return (
    <html lang="en" {...mantineHtmlProps}>
      <body>
        <ThemeProvider>
          <RootErrorPage {...props} />
        </ThemeProvider>
      </body>
    </html>
  );
}
