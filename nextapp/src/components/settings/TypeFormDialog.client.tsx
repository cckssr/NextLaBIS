"use client";

import { Button, Modal, Skeleton, Stack, Text } from "@mantine/core";
import { useEffect, useState, type ReactNode } from "react";

import type { TypeChoices } from "@/lib/masterdata/typeSettings";
import { requestTypeChoices } from "@/lib/masterdata/typeRequests";

export interface TypeFormDialogProps {
  title: string;
  opened: boolean;
  onClose: () => void;
  /** By default the server loads them. */
  onLoadChoices?: () => Promise<TypeChoices>;
  /** The form, once its choices are there. */
  children: (choices: TypeChoices) => ReactNode;
}

/** Mounted with the dialog, so that the choices are new each time. */
function Loader({
  onLoadChoices = requestTypeChoices,
  children,
}: Pick<TypeFormDialogProps, "onLoadChoices" | "children">) {
  const [choices, setChoices] = useState<TypeChoices | null>(null);
  const [hasFailed, setHasFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let isCurrent = true;
    onLoadChoices().then(
      (loaded) => isCurrent && setChoices(loaded),
      () => isCurrent && setHasFailed(true),
    );
    return () => {
      isCurrent = false;
    };
  }, [onLoadChoices, attempt]);

  if (choices) return children(choices);
  if (hasFailed)
    return (
      <Stack align="flex-start">
        <Text size="sm" c="danger" role="alert">
          The server could not load the form.
        </Text>
        <Button
          variant="default"
          onClick={() => {
            setHasFailed(false);
            setAttempt(attempt + 1);
          }}
        >
          Try again
        </Button>
      </Stack>
    );
  return (
    <Stack role="status" aria-label="Loading the form">
      {[1, 2, 3, 4].map((row) => (
        <Skeleton key={row} h={56} />
      ))}
    </Stack>
  );
}

/** Dialog with a form for a type. Only its buttons close it and lose the input. */
export function TypeFormDialog({
  title,
  opened,
  onClose,
  ...loader
}: TypeFormDialogProps) {
  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={title}
      closeOnClickOutside={false}
      closeOnEscape={false}
      closeButtonProps={{ "aria-label": "Close" }}
    >
      <Loader {...loader} />
    </Modal>
  );
}
