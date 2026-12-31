import { Box, CheckIcon, Group, VisuallyHidden } from "@mantine/core";
import type { ReactNode } from "react";

export interface PickedOptionProps {
  /** The value is in the list of the field already. */
  picked: boolean;
  /** Says it to screen readers; for a `Select`, which cannot. */
  announce?: boolean;
  children?: ReactNode;
}

/**
 * An option of a field with several values: a check mark shows that it is
 * picked already, and picking it again removes it. Without a mark its place
 * stays empty, so that all options are aligned.
 */
export function PickedOption({
  picked,
  announce = false,
  children,
}: PickedOptionProps) {
  return (
    <Group gap="xs" wrap="nowrap" align="flex-start" flex={1} miw={0}>
      {/* Check mark, at the height of the first line. */}
      <Box w={12} flex="none" pt={2} c="dimmed" aria-hidden>
        {picked && <CheckIcon size={12} />}
      </Box>
      {/* The option itself. */}
      <Box flex={1} miw={0}>
        {children}
        {picked && announce && <VisuallyHidden>, selected</VisuallyHidden>}
      </Box>
    </Group>
  );
}
