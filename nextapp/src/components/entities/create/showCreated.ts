import { notifications } from "@mantine/notifications";
import { IconCheck } from "@tabler/icons-react";
import { createElement } from "react";

/** Confirms a new entity on the page that opens after it. */
export function showCreated(code: string) {
  notifications.show({
    icon: createElement(IconCheck, { size: 18, "aria-hidden": true }),
    color: "success",
    message: `${code} created`,
  });
}
