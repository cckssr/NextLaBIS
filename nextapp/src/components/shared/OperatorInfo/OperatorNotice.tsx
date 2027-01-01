import { Alert } from "@mantine/core";
import { IconInfoCircle } from "@tabler/icons-react";

export interface OperatorNoticeProps {
  /** Plain text; line breaks are kept. */
  message: string;
}

/** What the operator wants to tell all users, e.g. planned maintenance. */
export function OperatorNotice({ message }: OperatorNoticeProps) {
  return (
    <Alert
      role="note"
      aria-label="Notice"
      color="warning"
      icon={<IconInfoCircle aria-hidden />}
      style={{ overflowWrap: "anywhere", whiteSpace: "pre-line" }}
    >
      {message}
    </Alert>
  );
}
