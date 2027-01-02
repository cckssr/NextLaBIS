"use client";

import { Alert, EmptyState, Select, Stack, Text, Title } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { IconCheck, IconNotebook } from "@tabler/icons-react";
import { useRouter } from "next/navigation";
import { useDeferredValue, useState, useTransition } from "react";

import {
  SortableTable,
  type ColumnDef,
} from "@/components/shared/SortableTable/SortableTable.client";
import {
  SPACE_USE_LABELS,
  SPACE_USES,
  type SpaceUse,
} from "@/lib/eln/inventory";
import { requestSpaceUse } from "@/lib/eln/inventoryRequests";
import type { InventorySettings } from "@/lib/eln/model";
import { entityHref } from "@/lib/utils/entityHref";
import { formatCount } from "@/lib/utils/pluralize";
import { TypeListFilter } from "./TypeListFilter.client";
import { useAddressState } from "./useAddressState";

export interface InventorySpacesProps extends InventorySettings {
  /** The user is an administrator of the server. */
  canChange: boolean;
  /** By default the server does it. */
  onChange?: typeof requestSpaceUse;
}

/** All spaces with a choice between lab notebook and inventory. It is saved at once. */
export function InventorySpaces({
  spaces,
  canChange,
  onChange = requestSpaceUse,
}: InventorySpacesProps) {
  const router = useRouter();
  const address = useAddressState();
  const text = address.get("q") ?? "";
  // Typing goes on while a long list is drawn.
  const shownText = useDeferredValue(text).trim().toUpperCase();
  const [sending, setSending] = useState(false);
  const [refreshing, startRefresh] = useTransition();
  const [error, setError] = useState<string>();

  if (!spaces || !canChange)
    return (
      <EmptyState>
        <EmptyState.Indicator>
          <IconNotebook stroke={1.5} aria-hidden />
        </EmptyState.Indicator>
        <EmptyState.Title order={1}>Inventory</EmptyState.Title>
        <EmptyState.Description>
          {canChange || !spaces
            ? "You see no settings of the openBIS ELN on this server, so there is nothing to change here."
            : "Only administrators of the server can change which spaces are in the inventory."}
        </EmptyState.Description>
      </EmptyState>
    );

  async function change(code: string, use: SpaceUse) {
    setSending(true);
    setError(undefined);
    try {
      const result = await onChange(code, use);
      if (result.ok) {
        notifications.show({
          icon: <IconCheck size={18} aria-hidden />,
          color: "success",
          message: `${code}: ${SPACE_USE_LABELS[use]}`,
        });
        startRefresh(() => router.refresh());
      } else setError(`${code}: ${result.formError}`);
    } catch {
      setError("The server did not answer. Load the page again.");
    }
    setSending(false);
  }

  const shown = spaces.filter(({ code }) => code.includes(shownText));
  const columns: ColumnDef[] = [
    { key: "code", label: "Space", linkKey: "href" },
    {
      key: "label",
      label: "Part of",
      width: 340,
      render: (row) => {
        const space = spaces.find(({ code }) => code === row.code);
        if (!space) return null;
        if (space.isFixed)
          return (
            <Text size="sm">
              {SPACE_USE_LABELS[space.use]}{" "}
              <Text span inherit c="dimmed">
                (fixed by the ELN)
              </Text>
            </Text>
          );
        return (
          <Select
            size="xs"
            aria-label={`${space.code} is part of`}
            data={SPACE_USES.map((value) => ({
              value,
              label: SPACE_USE_LABELS[value],
            }))}
            value={space.use}
            allowDeselect={false}
            disabled={sending || refreshing}
            onChange={(value) =>
              value &&
              value !== space.use &&
              change(space.code, value as SpaceUse)
            }
          />
        );
      },
    },
  ];

  return (
    <Stack gap="md">
      {/* What the choice means. */}
      <Stack component="header" gap={4}>
        <Title order={1} size="h2">
          Inventory
        </Title>
        <Text size="sm" c="dimmed">
          The navigation lists the spaces of the inventory apart from those of
          the lab notebook, here and in the openBIS ELN. The choice changes
          nobody&apos;s access. It counts for new users that the ELN registers:
          they can edit the inventory, and only see what is read-only.
        </Text>
      </Stack>
      {/* Why openBIS refused the last change. */}
      {error && (
        <Alert color="danger" role="alert">
          {error}
        </Alert>
      )}
      <TypeListFilter
        placeholder="Code"
        defaultText={text}
        onTextChange={(value) => address.set("q", value)}
        scope="all"
        onScopeChange={() => undefined}
        result={formatCount(shown.length, "space")}
      />
      <SortableTable
        data={shown.map(({ code, use }) => ({
          code,
          href: entityHref("SPACE", code),
          label: SPACE_USE_LABELS[use],
        }))}
        columns={columns}
        rowKey="code"
        showSearch={false}
        emptyMessage="No spaces"
      />
    </Stack>
  );
}
