"use client";

import { AppShell } from "@mantine/core";

/**
 * Side navigation bar shown on all application pages.
 *
 * Placeholder: the real section navigation and tree browser are tracked in
 * epic #62 (2.2 Side Menu / Tree Browser).
 *
 * Server/Client:
 * - Client Component: AppShell.Navbar reads the AppShell context
 */
export function Navbar() {
  return <AppShell.Navbar>Navbar</AppShell.Navbar>;
}
