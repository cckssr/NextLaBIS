"use client";

import { Text } from "@mantine/core";

import type { ActionFailure } from "@/lib/entities/entityActions";
import { ErrorCode } from "@/components/shared/ErrorCode/ErrorCode.client";

export interface ActionErrorProps {
  /** `null` while nothing went wrong. */
  failure: Omit<ActionFailure, "ok"> | null;
}

/** Why an action on an entity failed, with the code of an error on the server. */
export function ActionError({ failure }: ActionErrorProps) {
  if (!failure) return null;
  return (
    <div role="alert">
      <Text size="sm" c="danger">
        {failure.error}
      </Text>
      <ErrorCode code={failure.errorCode} />
    </div>
  );
}
