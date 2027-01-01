"use client";

import { Code, Group, Text } from "@mantine/core";

import { CopyTextButton } from "@/components/shared/CopyTextButton/CopyTextButton.client";

export interface ErrorCodeProps {
  /** Without one, e.g. if the server did not answer, nothing is shown. */
  code: string | undefined;
}

/**
 * The code of an error on the server, to copy. It leads the administrator to
 * the entry in the log of the server, which says what happened.
 */
export function ErrorCode({ code }: ErrorCodeProps) {
  if (!code) return null;
  return (
    <Group gap="xs">
      <Text size="sm" c="dimmed">
        Error code <Code>{code}</Code>
      </Text>
      <CopyTextButton value={code} label="Copy error code" />
    </Group>
  );
}
