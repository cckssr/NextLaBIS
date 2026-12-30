import type { OperatorLink } from "@/lib/config/model";

/** All links that an operator can set. */
export const mockOperatorLinks: OperatorLink[] = [
  { label: "Imprint", href: "https://example.org/imprint" },
  { label: "Privacy", href: "https://example.org/privacy" },
  { label: "Help", href: "mailto:help@example.org" },
];
