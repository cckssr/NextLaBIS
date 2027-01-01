import { Anchor, Group } from "@mantine/core";

import type { OperatorLink } from "@/lib/config/model";

export interface OperatorLinksProps {
  links: readonly OperatorLink[];
}

/**
 * Imprint, privacy, and help of the operator. They open in a new tab, so that
 * unsaved changes stay on the page.
 */
export function OperatorLinks({ links }: OperatorLinksProps) {
  return (
    <Group component="nav" aria-label="About this site" gap="md" justify="center">
      {links.map(({ label, href }) => (
        <Anchor
          key={label}
          href={href}
          target="_blank"
          rel="noreferrer"
          size="sm"
          c="dimmed"
        >
          {label}
        </Anchor>
      ))}
    </Group>
  );
}
