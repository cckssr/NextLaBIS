"use client";

import { Button, Group, Text } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { IconCheck } from "@tabler/icons-react";
import { useState } from "react";

import type { TypeChangeResult } from "@/lib/masterdata/typeSettings";

export interface UndoNoticeProps {
  /** What has happened. */
  text: string;
  onUndo: () => Promise<TypeChangeResult>;
}

/** How long a change can be undone, in ms. */
const UNDO_TIME = 10_000;

/** Says that a change is saved, and offers to undo it if that is possible. */
export function showDone(text: string, onUndo?: UndoNoticeProps["onUndo"]) {
  notifications.show({
    icon: <IconCheck size={18} aria-hidden />,
    color: "success",
    autoClose: onUndo ? UNDO_TIME : undefined,
    message: onUndo ? <UndoNotice text={text} onUndo={onUndo} /> : text,
  });
}

/** Content of a notification about a change that one click takes back. */
export function UndoNotice({ text, onUndo }: UndoNoticeProps) {
  const [state, setState] = useState<"done" | "undoing" | "undone">("done");
  const [error, setError] = useState<string>();

  async function undo() {
    setState("undoing");
    setError(undefined);
    try {
      const result = await onUndo();
      if (result.ok) return setState("undone");
      setError(result.formError ?? "The change could not be undone.");
    } catch {
      setError("The server did not answer.");
    }
    setState("done");
  }

  return (
    <Group justify="space-between" wrap="nowrap" gap="sm">
      <div style={{ overflowWrap: "anywhere" }}>
        <Text size="sm">{state === "undone" ? "Undone" : text}</Text>
        {error && (
          <Text size="sm" c="danger" role="alert">
            {error}
          </Text>
        )}
      </div>
      {state !== "undone" && (
        <Button
          variant="default"
          size="compact-sm"
          flex="none"
          loading={state === "undoing"}
          onClick={undo}
        >
          Undo
        </Button>
      )}
    </Group>
  );
}
