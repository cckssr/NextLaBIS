"use client";

import { EmptyState } from "@mantine/core";
import { IconPlugConnected } from "@tabler/icons-react";

/**
 * Takes the place of a page that has only mock data while the app is connected
 * to openBIS, so that nobody takes made-up entities for real ones.
 */
export function NotConnected() {
  return (
    <EmptyState>
      <EmptyState.Indicator>
        <IconPlugConnected stroke={1.5} aria-hidden />
      </EmptyState.Indicator>
      <EmptyState.Title order={1}>
        This page is not connected to openBIS yet
      </EmptyState.Title>
      <EmptyState.Description>
        NextLaBIS cannot show your data here so far. Please use the openBIS
        ELN-LIMS for it.
      </EmptyState.Description>
    </EmptyState>
  );
}
