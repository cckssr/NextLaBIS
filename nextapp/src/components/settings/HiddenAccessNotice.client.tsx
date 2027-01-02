"use client";

import { Alert } from "@mantine/core";

export interface HiddenAccessNoticeProps {
  /** What is hidden, e.g. `groups`. */
  name: string;
}

/** Instead of what openBIS 20.10 shows only to administrators. */
export function HiddenAccessNotice({ name }: HiddenAccessNoticeProps) {
  return (
    <Alert color="gray">openBIS shows the {name} only to administrators.</Alert>
  );
}
