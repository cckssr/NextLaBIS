import type { Metadata } from "next";

import { SettingsOverview } from "@/components/settings/SettingsOverview.client";

export const metadata: Metadata = { title: "Settings" };

/** Overview of all settings. */
export default function SettingsPage() {
  return <SettingsOverview />;
}
