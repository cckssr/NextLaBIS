"use client";
import { AppShell } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { usePathname, useRouter } from "next/navigation";
import { TopNav } from "./TopNav.client";
import { Navbar } from "./SideNav.client";

/** Top nav view of each route that has its own nav button. */
const VIEW_BY_SEGMENT: Record<string, string> = {
  dashboard: "dashboard",
  inventory: "inventory",
  search: "search",
  create: "create-object",
  settings: "settings",
};

/** View of a pathname; "other" (no active button) for e.g. entity pages. */
function getViewType(pathname: string): string {
  return VIEW_BY_SEGMENT[pathname.split("/")[1]] ?? "other";
}

/**
 * Props for AppShellContent component.
 *
 * @property {React.ReactNode} children - The main content of the application
 */
interface AppShellContentProps {
  children: React.ReactNode;
}

/**
 * Client Component: Manages interactive state for the application shell.
 *
 * This component:
 * - Manages sidebar navigation state
 * - Handles navigation button interactions
 * - Renders header, sidebar, and main content
 * - Breadcrumbs are rendered by the entity pages, which resolve the trail
 *   on the server (see lib/breadcrumbs/getBreadcrumbs.ts)
 *
 * Server/Client:
 * - Client Component (interactive state management)
 *
 * @param {AppShellContentProps} props - Component props
 * @returns {React.ReactElement} Rendered shell content
 */
export default function AppShellContent({ children }: AppShellContentProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [navigationOpen, { toggle: burgerToggle }] = useDisclosure();

  const handleNavigateToDashboard = () => {
    router.push("/dashboard");
  };

  return (
    <AppShell
      padding="md"
      header={{ height: 60 }}
      navbar={{
        width: 300,
        breakpoint: "sm",
        collapsed: { mobile: !navigationOpen, desktop: !navigationOpen },
      }}
    >
      <TopNav
        currentView={{ type: getViewType(pathname) }}
        isNavigationOpen={navigationOpen}
        toggleNavigation={burgerToggle}
        navigateToDashboard={handleNavigateToDashboard}
        navigateToInventory={() => {}}
        navigateToSearch={() => {}}
        navigateToCreateObject={() => {}}
        navigateToSettings={() => {}}
      />

      <Navbar />

      <AppShell.Main maw={1200} ml={navigationOpen ? "md" : "auto"} mr="auto">
        {children}
      </AppShell.Main>
    </AppShell>
  );
}
