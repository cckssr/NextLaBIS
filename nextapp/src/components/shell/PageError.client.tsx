"use client";

import { Button, Code, EmptyState, Group, Text } from "@mantine/core";
import { IconBug, IconPlugConnectedX } from "@tabler/icons-react";

import { CopyTextButton } from "@/components/shared/CopyTextButton/CopyTextButton.client";

export interface PageErrorProps {
  /**
   * What Next.js passes to an error page. Only errors of the server have a
   * `digest`. In production it is all the browser learns about them; the log
   * of the server has the rest under the same code.
   */
  error: { digest?: string };
  /** Loads the page again. */
  retry: () => void;
}

/**
 * Shown when a page could not be loaded, mostly because openBIS does not
 * answer, or when it failed in the browser.
 */
export function PageError({ error: { digest }, retry }: PageErrorProps) {
  const Icon = digest ? IconPlugConnectedX : IconBug;
  const title = digest
    ? "This page could not be loaded"
    : "This page stopped working";
  return (
    <EmptyState py="xl">
      {/* Of the browser tab. A page that failed to load has none of its own. */}
      <title>{title}</title>
      <EmptyState.Indicator>
        <Icon stroke={1.5} aria-hidden />
      </EmptyState.Indicator>
      <EmptyState.Title order={1}>{title}</EmptyState.Title>
      <EmptyState.Description>
        {digest
          ? "openBIS may be starting or not reachable. Try again in a minute. If that does not help, send the error code to the administrator of your openBIS."
          : "Something went wrong while your browser showed this page. Try again, or reload the page. If that does not help, tell the administrator of your openBIS what you did before."}
      </EmptyState.Description>
      {/* Leads the administrator to the entry in the log of the server. */}
      {digest && (
        <Group gap="xs" justify="center">
          <Text size="sm" c="dimmed">
            Error code <Code>{digest}</Code>
          </Text>
          <CopyTextButton value={digest} label="Copy error code" />
        </Group>
      )}
      <EmptyState.Actions>
        <Button variant="default" onClick={retry}>
          Try again
        </Button>
      </EmptyState.Actions>
    </EmptyState>
  );
}
