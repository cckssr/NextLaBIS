"use client";

import { Text } from "@mantine/core";

import { ErrorCode } from "@/components/shared/ErrorCode/ErrorCode.client";

export interface SettingsFailureProps {
  /** `code` leads to the entry in the log of the server. */
  failure: { text: string; code?: string } | null | undefined;
}

/** Why the server refused something; nothing while there is no failure. */
export function SettingsFailure({ failure }: SettingsFailureProps) {
  if (!failure) return null;
  return (
    <div role="alert">
      <Text size="sm" c="danger">
        {failure.text}
      </Text>
      <ErrorCode code={failure.code} />
    </div>
  );
}
