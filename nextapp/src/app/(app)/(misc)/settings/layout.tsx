import { SettingsLayout } from "@/components/settings/SettingsLayout.client";

/** Navigation of the settings around each of their pages. */
export default function Layout({ children }: { children: React.ReactNode }) {
  return <SettingsLayout>{children}</SettingsLayout>;
}
