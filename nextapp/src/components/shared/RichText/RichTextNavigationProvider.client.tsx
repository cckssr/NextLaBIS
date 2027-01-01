"use client";

import { useRouter } from "next/navigation";
import { useMemo, type ReactNode } from "react";

import { RichTextNavigationContext } from "./richTextNavigation";

export interface RichTextNavigationProviderProps {
  /**
   * Of the openBIS server. Links that users have copied from its ELN then open
   * here as well.
   */
  openbisOrigin?: string;
  children: ReactNode;
}

/**
 * Lets links to objects in rich texts open in the app without loading it
 * again. Once around all pages.
 */
export function RichTextNavigationProvider({
  openbisOrigin,
  children,
}: RichTextNavigationProviderProps) {
  const { push } = useRouter();
  const navigation = useMemo(
    () => ({ openbisOrigin, navigate: (href: string) => push(href) }),
    [openbisOrigin, push],
  );
  return (
    <RichTextNavigationContext value={navigation}>
      {children}
    </RichTextNavigationContext>
  );
}
