"use client";

import { Button, EmptyState } from "@mantine/core";
import { IconPlugConnectedX } from "@tabler/icons-react";

export interface PageErrorProps {
  /** Loads the page again. */
  retry: () => void;
}

/**
 * Shown when a page could not be loaded, mostly because openBIS does not
 * answer. In production Next.js hides the error itself from the browser; it is
 * in the log of the server.
 */
export function PageError({ retry }: PageErrorProps) {
  return (
    <EmptyState py="xl">
      <EmptyState.Indicator>
        <IconPlugConnectedX stroke={1.5} aria-hidden />
      </EmptyState.Indicator>
      <EmptyState.Title order={1}>
        This page could not be loaded
      </EmptyState.Title>
      <EmptyState.Description>
        openBIS may be starting or not reachable. Try again in a minute. If that
        does not help, tell the administrator of your openBIS.
      </EmptyState.Description>
      <EmptyState.Actions>
        <Button variant="default" onClick={retry}>
          Try again
        </Button>
      </EmptyState.Actions>
    </EmptyState>
  );
}
