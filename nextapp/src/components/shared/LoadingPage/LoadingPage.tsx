import { VisuallyHidden } from "@mantine/core";
import type { ReactNode } from "react";

export interface LoadingPageProps {
  /** Outline of the page, from the same parts as the page itself. */
  children: ReactNode;
}

/**
 * Takes the place of a page while the server loads it. Screen readers hear one
 * word instead of the empty outline, and nothing in it can get the focus,
 * because the page replaces it in a moment.
 */
export function LoadingPage({ children }: LoadingPageProps) {
  return (
    <>
      <VisuallyHidden role="status">Loading</VisuallyHidden>
      <div inert>{children}</div>
    </>
  );
}
