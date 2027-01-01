"use client";

import {
  Button,
  Center,
  Group,
  Image,
  Loader,
  Modal,
  Stack,
  Text,
} from "@mantine/core";
import { IconDownload } from "@tabler/icons-react";
import { useState } from "react";

export interface FilePreviewDialogProps {
  opened: boolean;
  onClose: () => void;
  name: string;
  /** Address of the image. */
  src: string;
  /** Address that downloads the file itself. */
  downloadHref: string;
}

/** Mounted with the dialog, so that it starts anew each time. */
function PreviewImage({ name, src }: { name: string; src: string }) {
  const [state, setState] = useState<"loading" | "shown" | "failed">("loading");
  if (state === "failed")
    return (
      <Text size="sm" role="alert">
        This file cannot be shown. Download it to open it with a program.
      </Text>
    );
  return (
    <>
      {state === "loading" && (
        <Center mih={200}>
          <Loader aria-label="Loading" />
        </Center>
      )}
      <Image
        src={src}
        alt={name}
        fit="contain"
        mah="70dvh"
        // Hidden instead of left out, or it would not load.
        display={state === "shown" ? undefined : "none"}
        onLoad={() => setState("shown")}
        onError={() => setState("failed")}
      />
    </>
  );
}

/** Shows an image among the files of an entity, with a button to download it. */
export function FilePreviewDialog({
  opened,
  onClose,
  name,
  src,
  downloadHref,
}: FilePreviewDialogProps) {
  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={name}
      size="xl"
      centered
      styles={{ title: { overflowWrap: "anywhere" } }}
      closeButtonProps={{ "aria-label": "Close" }}
    >
      <Stack>
        <PreviewImage name={name} src={src} />
        {/* The preview can be smaller than the file. */}
        <Group justify="flex-end">
          <Button
            component="a"
            href={downloadHref}
            download
            variant="default"
            leftSection={<IconDownload size={16} aria-hidden />}
          >
            Download original
          </Button>
        </Group>
      </Stack>
    </Modal>
  );
}
