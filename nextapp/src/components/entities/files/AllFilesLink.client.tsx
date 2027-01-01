"use client";

import { Button } from "@mantine/core";
import { IconArrowsMaximize } from "@tabler/icons-react";
import Link from "next/link";

import { filesHref } from "@/lib/files/filesView";
import type { FileOwnerKind } from "@/lib/files/model";
import { useOpenFolder } from "./useOpenFolder";

export interface AllFilesLinkProps {
  kind: FileOwnerKind;
  permId: string;
  /** The one that is open in the list at first. @default "" */
  firstFolder?: string;
}

/** Leads to the page with all files, in the folder that is open in the list. */
export function AllFilesLink({ kind, permId, firstFolder }: AllFilesLinkProps) {
  const [folder] = useOpenFolder(permId);
  return (
    <Button
      component={Link}
      href={filesHref(kind, permId, folder ?? firstFolder)}
      // The list of files can be long.
      prefetch={false}
      variant="default"
      leftSection={<IconArrowsMaximize size={16} aria-hidden />}
    >
      Open all files
    </Button>
  );
}
