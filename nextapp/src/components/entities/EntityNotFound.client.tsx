"use client";

import { Button, Stack, Text, Title } from "@mantine/core";
import Link from "next/link";

/**
 * Shown when openBIS returns no entity for the id in the address. openBIS
 * gives the same answer for an entity that does not exist and for one the
 * user may not see, so the text names both.
 */
export function EntityNotFound() {
  return (
    <Stack align="flex-start">
      <Title order={1} size="h2">
        Not found or no access
      </Title>
      <Text maw={560}>
        There is no entity at this address, or your account has no access to it.
        If a colleague sent you the link, ask them for access to the space.
      </Text>
      <Button component={Link} href="/dashboard" variant="default">
        Go to dashboard
      </Button>
    </Stack>
  );
}
