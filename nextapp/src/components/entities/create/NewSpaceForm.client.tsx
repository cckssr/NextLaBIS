"use client";

import { Button, EmptyState } from "@mantine/core";
import { IconLock } from "@tabler/icons-react";
import Link from "next/link";

import { requestCreation } from "@/lib/entities/entityRequests";
import type { CreateSpace } from "@/lib/spaces/model";
import { NewDescribedEntityForm } from "./NewDescribedEntityForm.client";
import { NewEntityKindNav } from "./NewEntityKindNav.client";

export interface NewSpaceFormProps {
  /** Whether the user has the right to create spaces. */
  canCreate: boolean;
  /** Without it, the server creates the space. */
  onCreate?: CreateSpace;
}

const createOnServer: CreateSpace = (data) =>
  requestCreation({ kind: "SPACE", data });

/**
 * Creates a space: its code and description. Whoever opens the address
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
      navigation={<NewEntityKindNav current="SPACE" canCreateSpace />}
      hint="A space holds projects and decides who has access to them. You become its administrator. Everyone else needs a role, which is assigned in openBIS."
      onCreate={({ code, description }) => onCreate({ code, description })}
    />
  );
}
