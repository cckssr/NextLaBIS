"use client";

import { Text } from "@mantine/core";
import { useMemo, useRef, useState } from "react";

import type { UploadProgress } from "@/lib/files/uploadFiles";
import {
  findUploadErrors,
  renameRefusedItems,
  summarizeUploadErrors,
  type UploadItem,
} from "@/lib/files/uploadItems";
import { useEntityEditPart } from "@/components/shared/EntityEdit/entityEditContext";
import { UploadFiles } from "../upload/UploadFiles.client";

export interface NewDatasetFilesProps {
  value: readonly UploadItem[];
  onChange: (items: readonly UploadItem[]) => void;
  /** While the files are sent. */
  progress: UploadProgress | null;
  onCancel: () => void;
}

/**
 * The files of a new dataset. A part of the edit mode, always required: a
 * dataset without files cannot get any later.
 */
export function NewDatasetFiles({
  value,
  onChange,
  progress,
  onCancel,
}: NewDatasetFilesProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [isMissing, setIsMissing] = useState(false);
  const errors = useMemo(() => findUploadErrors(value, "DATASET"), [value]);
  const error = isMissing
    ? "Choose at least one file"
    : summarizeUploadErrors(errors);

  const changed = value.length > 0;
  const hasError = error !== null;
  const fields = useMemo(
    () =>
      changed || hasError
        ? [{ key: "new-dataset-files", label: "Files", changed, hasError }]
        : [],
    [changed, hasError],
  );
  const focus = () => ref.current?.focus();

  useEntityEditPart(
    { fields, locked: false, backup: "none" },
    {
      prepare: () => {
        setIsMissing(!changed);
        return changed && errors.size === 0 ? {} : null;
      },
      applyResult: () => [],
      discard: () => {
        onChange([]);
        setIsMissing(false);
        return () => onChange(value);
      },
      focus,
      focusFirstError: () => {
        if (hasError) focus();
        return hasError;
      },
      focusField: focus,
    },
  );

  return (
    <>
      <Text size="sm" c="dimmed" mb="sm">
        openBIS keeps the files of a dataset as they are: none can be added,
        changed, or removed later.
      </Text>
      <UploadFiles
        ref={ref}
        items={value}
        onChange={(items) => {
          setIsMissing(false);
          onChange(items);
        }}
        errors={errors}
        error={error}
        onRenameRefused={() => onChange(renameRefusedItems(value, "DATASET"))}
        progress={progress}
        onCancel={onCancel}
      />
    </>
  );
}
