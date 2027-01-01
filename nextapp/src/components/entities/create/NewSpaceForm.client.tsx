"use client";

import { Anchor, Button, EmptyState, Group } from "@mantine/core";
import { IconArrowLeft, IconLock } from "@tabler/icons-react";
import Link from "next/link";

import { requestCreation } from "@/lib/entities/entityRequests";
import type { CreateSpace } from "@/lib/spaces/model";
import { NewDescribedEntityForm } from "./NewDescribedEntityForm.client";

export interface NewSpaceFormProps {
  /** Whether the user has the right to create spaces. */
  canCreate: boolean;
  /** Without it, the server creates the space. */
  onCreate?: CreateSpace;
}

const createOnServer: CreateSpace = (data) =>
  requestCreation({ kind: "SPACE", data });

/**
 * Creates a space: its code and description. Most users may not, so the
 * dashboard offers it only to those who can; whoever opens the address
 * without the right reads why there is no form.
 */
export function NewSpaceForm({
  canCreate,
  onCreate = createOnServer,
}: NewSpaceFormProps) {
  if (!canCreate)
    return (
      <EmptyState>
        <EmptyState.Indicator>
          <IconLock stroke={1.5} aria-hidden />
        </EmptyState.Indicator>
        <EmptyState.Title order={1}>You cannot create spaces</EmptyState.Title>
        <EmptyState.Description>
          Only administrators of a space or of the openBIS server can. Ask one
          of them to create it and to give you access.
        </EmptyState.Description>
        <EmptyState.Actions>
          <Button component={Link} href="/dashboard" variant="default">
            Go to dashboard
          </Button>
        </EmptyState.Actions>
      </EmptyState>
    );
  return (
    <NewDescribedEntityForm
      kind="SPACE"
      navigation={
        <Anchor
          component={Link}
          href="/dashboard"
          size="sm"
          style={{ alignSelf: "flex-start" }}
        >
          <Group gap={4} wrap="nowrap">
            <IconArrowLeft size={14} aria-hidden />
            Back to dashboard
          </Group>
        </Anchor>
      }
      hint="A space holds projects and decides who has access to them. You become its administrator. Everyone else needs a role, which is assigned in openBIS."
      onCreate={({ code, description }) => onCreate({ code, description })}
    />
  );
}
