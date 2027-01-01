"use client";

import {
  Center,
  Image,
  Loader,
  Modal,
  Text,
  ThemeIcon,
  UnstyledButton,
} from "@mantine/core";
import { IconArrowsMaximize } from "@tabler/icons-react";
import { useState } from "react";

import classes from "./PreviewImage.module.css";

export interface PreviewImageProps {
  /** Name of the file. */
  name: string;
  src: string;
}

/**
 * Image of a file; a click shows it as large as the window. Needs a `key` with
 * the address, so that it starts anew for each image.
 */
export function PreviewImage({ name, src }: PreviewImageProps) {
  const [state, setState] = useState<"loading" | "shown" | "failed">("loading");
  const [isEnlarged, setEnlarged] = useState(false);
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
      {/* The image, with a sign that it can be enlarged. */}
      <UnstyledButton
        className={classes.button}
        aria-label={`Enlarge ${name}`}
        // Hidden instead of left out, or the image would not load.
        display={state === "shown" ? undefined : "none"}
        onClick={() => setEnlarged(true)}
      >
        <Image
          src={src}
          alt={name}
          fit="contain"
          mah="60dvh"
          onLoad={() => setState("shown")}
          onError={() => setState("failed")}
        />
        <ThemeIcon variant="default" className={classes.sign}>
          <IconArrowsMaximize size={16} aria-hidden />
        </ThemeIcon>
      </UnstyledButton>
      {/* The image alone. In a stack, Escape closes only this dialog. */}
      <Modal
        opened={isEnlarged}
        onClose={() => setEnlarged(false)}
        stackId="image"
        title={name}
        fullScreen
        classNames={{
          content: classes.content,
          title: classes.title,
          body: classes.body,
        }}
        closeButtonProps={{ "aria-label": "Close image" }}
      >
        <Image src={src} alt={name} fit="contain" h="100%" />
      </Modal>
    </>
  );
}
