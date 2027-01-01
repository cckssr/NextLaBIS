"use client";

import { Button, Center, Image, Loader, Stack, Text } from "@mantine/core";
import { IconDownload } from "@tabler/icons-react";
import { useState } from "react";

import { parentFolder } from "@/lib/files/fileTree";
import type { OpenbisFile } from "@/lib/model/OpenBISModel";
import { useDisplayLocale } from "@/lib/properties/format/displayLocaleContext";
import { useDisplayTimeZone } from "@/lib/properties/format/displayTimeZoneContext";
import { formatDay } from "@/lib/utils/datetimeFunctions";
import { formatFileSize } from "@/lib/utils/formatFileSize";

export interface FileDetailsProps {
  file: Pick<OpenbisFile, "path" | "name" | "size" | "lastModified">;
  /** Address of the image; files that are no image have none. */
  src?: string;
  /** Address that downloads the file itself. */
  downloadHref: string;
}

/** Needs a `key` with the address, so that it starts anew for each image. */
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
        mah="60dvh"
        // Hidden instead of left out, or it would not load.
        display={state === "shown" ? undefined : "none"}
        onLoad={() => setState("shown")}
        onError={() => setState("failed")}
      />
    </>
  );
}

/** One file: its image, if it has one, where it is, and its download. */
export function FileDetails({ file, src, downloadHref }: FileDetailsProps) {
  const locale = useDisplayLocale();
  const timeZone = useDisplayTimeZone();
  const { path, name, size, lastModified } = file;
  const facts = [
    size !== undefined && formatFileSize(size, locale),
    lastModified && formatDay(lastModified, locale, timeZone),
    parentFolder(path) && `in ${parentFolder(path).slice(1)}`,
  ].filter(Boolean);
  return (
    <Stack gap="sm">
      {src && <PreviewImage key={src} name={name} src={src} />}
      {/* Size, date, and folder. */}
      {facts.length > 0 && (
        <Text size="sm" c="dimmed" style={{ overflowWrap: "anywhere" }}>
          {facts.join(" · ")}
        </Text>
      )}
      {/* The image can be smaller than the file. */}
      <Button
        component="a"
        href={downloadHref}
        download
        variant="default"
        style={{ alignSelf: "flex-start" }}
        leftSection={<IconDownload size={16} aria-hidden />}
      >
        {src ? "Download original" : "Download"}
      </Button>
    </Stack>
  );
}
