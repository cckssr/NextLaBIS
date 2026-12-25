import React from "react";
import AppShellContent, {
  type AppShellContentProps,
} from "./AppShellContent.client";

/**
 * Server Component: Root layout for the application shell.
 *
 * This component:
 * - Delegates interactive state management to AppShellContent (Client Component)
 * - Passes children to AppShellContent for rendering
 *
 * Responsibilities:
 * - Server-side layout composition
 * - Pass children to Client Component
 *
 * Server/Client:
 * - Server Component (no "use client")
 * - Synchronous on purpose: it fetches no data, and a synchronous component
 *   can be rendered in Storybook (see AppShellLayout.stories.tsx)
 *
 * Note: Breadcrumbs are not part of the shell; entity pages render them
 * with a trail from lib/breadcrumbs/getBreadcrumbs.ts.
 *
 * @param {AppShellContentProps} props - Component props
 * @returns {React.ReactElement} Rendered app shell
 */
export default function AppShellLayout({
  navigation,
  children,
}: AppShellContentProps): React.ReactElement {
  return <AppShellContent navigation={navigation}>{children}</AppShellContent>;
}
