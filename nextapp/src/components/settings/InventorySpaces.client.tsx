"use client";

import { EmptyState, Select, Stack, Text, Title } from "@mantine/core";
import { IconNotebook } from "@tabler/icons-react";
import { useDeferredValue } from "react";

import {
  SortableTable,
  type ColumnDef,
} from "@/components/shared/SortableTable/SortableTable.client";
import { filterByText } from "@/lib/access/access";
import {
  SPACE_USE_LABELS,
  SPACE_USES,
  type SpaceUse,
} from "@/lib/eln/inventory";
import { requestSpaceUse } from "@/lib/eln/inventoryRequests";
import type { InventorySettings } from "@/lib/eln/model";
import { entityHref } from "@/lib/utils/entityHref";
import { formatCount } from "@/lib/utils/pluralize";
import { SettingsFailure } from "./SettingsFailure.client";
import { TypeListFilter } from "./TypeListFilter.client";
import { useInstantChange } from "./useInstantChange";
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
  const address = useAddressState();
  const text = address.get("q") ?? "";
  // Typing goes on while a long list is drawn.
  const shownText = useDeferredValue(text);
  const { change, failure, isPending } = useInstantChange();

  if (!spaces || !canChange)
    return (
      <EmptyState>
        <EmptyState.Indicator>
          <IconNotebook stroke={1.5} aria-hidden />
        </EmptyState.Indicator>
        <EmptyState.Title order={1}>Inventory</EmptyState.Title>
        <EmptyState.Description>
          {canChange
            ? "You see no settings of the openBIS ELN on this server, so there is nothing to change here."
            : "Only administrators of the server can change which spaces are in the inventory."}
        </EmptyState.Description>
      </EmptyState>
    );

  const move = async (code: string, use: SpaceUse) => {
    const result = await onChange(code, use);
    return result.ok ? { ...result, code } : result;
  };
  const shown = filterByText(spaces, shownText, ({ code }) => code);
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
            disabled={isPending}
            onChange={(value) =>
              value &&
              value !== space.use &&
              change({
                subject: space.code,
                send: () => move(space.code, value as SpaceUse),
                done: `${space.code}: ${SPACE_USE_LABELS[value as SpaceUse]}`,
                undo: () => move(space.code, space.use),
              })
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
      <SettingsFailure failure={failure} />
      <TypeListFilter
        placeholder="Code"
        defaultText={text}
        onTextChange={(value) => address.set("q", value)}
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
        pageSize={100}
        listKey={shownText}
        emptyMessage={text ? "No space matches the filter" : "No spaces"}
      />
    </Stack>
  );
}
