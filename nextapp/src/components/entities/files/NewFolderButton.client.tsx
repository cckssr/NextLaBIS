"use client";

import { Button } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { IconFolderPlus } from "@tabler/icons-react";
import { useRouter } from "next/navigation";

import type { ChangeFiles } from "@/lib/files/fileChanges";
import {
  closestFolder,
  findFolders,
  nameOf,
  parentFolder,
  TOP_FOLDER,
} from "@/lib/files/fileTree";
import { requestFileChange } from "@/lib/files/requestFileChange";
import type { UploadOwner } from "@/lib/files/uploadParams";
import type { OpenbisFile } from "@/lib/model/OpenBISModel";
import { FileNameDialog } from "./FileNameDialog.client";
import { useOpenFolder } from "./useOpenFolder";

export interface NewFolderButtonProps {
  owner: UploadOwner;
  files: readonly Pick<OpenbisFile, "path">[];
  /** Paths of its folders. */
  folders?: readonly string[];
  /** Without it, the server creates the folder. */
  onChange?: ChangeFiles;
}

/** Creates a folder in the one that is open, and opens it. */
export function NewFolderButton({
  owner,
  files,
  folders,
  onChange = requestFileChange,
}: NewFolderButtonProps) {
  const router = useRouter();
  const [opened, dialog] = useDisclosure();
  const [chosen, setFolder] = useOpenFolder(owner.permId);
  const all = findFolders(files, folders);
  const folder = closestFolder(chosen ?? TOP_FOLDER, all);

  async function handleCreate(name: string) {
    const path = `${folder}/${name}`;
    const result = await onChange(owner, { type: "createFolder", path });
    if (result.ok) {
      setFolder(path);
      router.refresh();
    }
    return result;
  }

  return (
    <>
      <Button
        variant="default"
        leftSection={<IconFolderPlus size={16} aria-hidden />}
        onClick={dialog.open}
      >
        New folder
      </Button>
      <FileNameDialog
        opened={opened}
        onClose={dialog.close}
        title={folder ? `New folder in ${nameOf(folder)}` : "New folder"}
        action="Create"
        taken={[...files.map(({ path }) => path), ...all]
          .filter((path) => parentFolder(path) === folder)
          .map(nameOf)}
        onSave={handleCreate}
      />
    </>
  );
}
