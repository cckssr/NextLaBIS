"use client";

import { Button, Group, Text } from "@mantine/core";
import Link from "next/link";
import { useState } from "react";

import type { EntityActionResult } from "@/lib/entities/entityActions";
import { ActionError, type ActionErrorProps } from "./ActionError.client";

export interface DeletedNoticeProps {
  /** Code of the entity that was deleted, or name of the file. */
  code: string;
  /** Path of its page, to open it after the undo; files have none. */
  href?: string;
  /** Brings it back from the trash. */
  onUndo: () => Promise<EntityActionResult>;
  /** The link to the page was used. */
  onOpen?: () => void;
}

/**
 * Text of the notification after something was moved to the trash, with *Undo*.
 * An error of the undo is shown here as well, because its dialog is gone.
 */
export function DeletedNotice({
  code,
  href,
  onUndo,
  onOpen,
}: DeletedNoticeProps) {
  const [state, setState] = useState<"deleted" | "sending" | "restored">(
    "deleted",
  );
  const [failure, setFailure] = useState<ActionErrorProps["failure"]>(null);

  async function handleUndo() {
    setState("sending");
    setFailure(null);
    const result = await onUndo();
    setState(result.ok ? "restored" : "deleted");
    if (!result.ok) setFailure(result);
  }

  const buttonProps = {
    size: "compact-sm",
    variant: "default",
    flex: "none",
  } as const;

  return (
    <>
      <Group justify="space-between" wrap="nowrap">
        <Text size="sm" style={{ overflowWrap: "anywhere" }}>
          {code} {state === "restored" ? "restored" : "moved to the trash"}
        </Text>
        {state === "restored" ? (
          href && (
            <Button
              {...buttonProps}
              component={Link}
              href={href}
              onClick={onOpen}
            >
              Open
            </Button>
          )
        ) : (
          <Button
            {...buttonProps}
            loading={state === "sending"}
            onClick={() => void handleUndo()}
          >
            Undo
          </Button>
        )}
      </Group>
      <ActionError failure={failure} />
    </>
  );
}
