"use client";

import { Button, EmptyState } from "@mantine/core";
import { IconFileUnknown } from "@tabler/icons-react";

/**
 * Shown when openBIS returns no entity for the id in the address. openBIS
 * gives the same answer for an entity that does not exist and for one the
 * user may not see, so the text names both.
 */
export function EntityNotFound() {
  return (
    <EmptyState
      icon={<IconFileUnknown stroke={1.5} />}
      title="Not found or no access"
      description="There is no entity at this address, or your account has no access to it. If a colleague sent you the link, ask them for access to the space."
    >
      <EmptyState.Actions>
        <Button variant="default">Go to dashboard</Button>
      </EmptyState.Actions>
    </EmptyState>
  );
}
