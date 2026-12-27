"use client";

import { Center } from "@mantine/core";

import {
  PageError,
  type PageErrorProps,
} from "@/components/shell/PageError.client";

/**
 * The login page or the app shell itself failed, e.g. because openBIS does not
 * tell who is signed in. Errors of pages end in `(app)/error.tsx`.
 */
export default function RootErrorPage(props: PageErrorProps) {
  return (
    <Center component="main" mih="100dvh">
      <PageError {...props} />
    </Center>
  );
}
