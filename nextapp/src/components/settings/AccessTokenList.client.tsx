"use client";

import {
  ActionIcon,
  Alert,
  Badge,
  Button,
  Group,
  SegmentedControl,
  Stack,
  Text,
  Title,
  Tooltip,
} from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { notifications } from "@mantine/notifications";
import { IconCheck, IconPlus, IconTrash } from "@tabler/icons-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import {
  SortableTable,
  type ColumnDef,
} from "@/components/shared/SortableTable/SortableTable.client";
import type {
  AccessToken,
  AccessTokens,
  TokenState,
} from "@/lib/accessTokens/accessToken";
import {
  requestNewToken,
  requestTokenRevocation,
} from "@/lib/accessTokens/tokenRequests";
import { formatInstantForDisplay } from "@/lib/properties/format/dateTime";
import { useDisplayLocale } from "@/lib/properties/format/displayLocaleContext";
import { useDisplayTimeZone } from "@/lib/properties/format/displayTimeZoneContext";
import { formatUserName } from "@/lib/utils/userFunctions";
import { NewTokenDialog } from "./NewTokenDialog.client";
import { RevokeTokenDialog } from "./RevokeTokenDialog.client";
import { useAddressState } from "./useAddressState";

export interface AccessTokenListProps extends AccessTokens {
  /** By default the server does both. */
  onCreate?: typeof requestNewToken;
  onRevoke?: typeof requestTokenRevocation;
}

/** Only what needs attention gets a badge. */
const STATE_BADGES: Partial<
  Record<TokenState, { color: string; label: string }>
> = {
  expiresSoon: { color: "warning", label: "Expires soon" },
  expired: { color: "danger", label: "Expired" },
};

/** Access tokens of the user, to create and to revoke them. */
export function AccessTokenList({
  isEnabled,
  maxValidity,
  tokens,
  onCreate = requestNewToken,
  onRevoke = requestTokenRevocation,
}: AccessTokenListProps) {
  const router = useRouter();
  const locale = useDisplayLocale();
  const timeZone = useDisplayTimeZone();
  const address = useAddressState();
  const [dialogOpened, dialog] = useDisclosure();
  const [revoking, setRevoking] = useState<AccessToken | null>(null);

  // Only administrators get the tokens of others.
  const hasOthers = tokens.some(({ isOwn }) => !isOwn);
  const showsAll = hasOthers && address.get("show") === "all";
  const format = (date: Date) =>
    formatInstantForDisplay(date, locale, timeZone);

  const rows = tokens
    .filter(({ isOwn }) => showsAll || isOwn)
    .map((token) => ({
      id: token.id,
      name: token.name,
      owner: formatUserName(token.owner),
      // Dates in this form sort correctly as text, unlike as shown.
      validTo: token.validTo.toISOString(),
      validToText: format(token.validTo),
      lastUsed: token.lastUsed?.toISOString() ?? "",
      lastUsedText: token.lastUsed ? format(token.lastUsed) : "Never",
      created: token.created.toISOString(),
      createdText: format(token.created),
    }));
  const tokenOf = (id: unknown) => tokens.find((token) => token.id === id);

  const columns: ColumnDef[] = [
    {
      key: "name",
      label: "Name",
      minWidth: 200,
      // Other programs accept names of any length.
      render: ({ name }) => (
        <span style={{ overflowWrap: "anywhere" }}>{String(name)}</span>
      ),
    },
    ...(showsAll ? [{ key: "owner", label: "User" }] : []),
    {
      key: "validTo",
      displayKey: "validToText",
      label: "Valid until",
      render: (row) => {
        const badge = STATE_BADGES[tokenOf(row.id)?.state ?? "valid"];
        return (
          <Group gap="xs">
            {row.validToText}
            {badge && (
              <Badge variant="light" color={badge.color}>
                {badge.label}
              </Badge>
            )}
          </Group>
        );
      },
    },
    { key: "lastUsed", displayKey: "lastUsedText", label: "Last used" },
    { key: "created", displayKey: "createdText", label: "Created" },
    {
      key: "id",
      label: "Revoke",
      hiddenLabel: true,
      sortable: false,
      sticky: true,
      minWidth: 48,
      render: (row) => (
        <Tooltip label="Revoke">
          <ActionIcon
            variant="subtle"
            color="danger"
            aria-label={`Revoke ${row.name}`}
            onClick={() => setRevoking(tokenOf(row.id) ?? null)}
          >
            <IconTrash size={16} aria-hidden />
          </ActionIcon>
        </Tooltip>
      ),
    },
  ];

  return (
    <Stack gap="md">
      {/* Whose tokens the list shows, and a new one. */}
      <Group justify="space-between" gap="sm">
        <Title order={1} size="h2">
          Access tokens
        </Title>
        <Group gap="sm">
          {hasOthers && (
            <SegmentedControl
              aria-label="Tokens of"
              data={[
                { value: "own", label: "Mine" },
                { value: "all", label: "All users" },
              ]}
              value={showsAll ? "all" : "own"}
              onChange={(value) =>
                address.set("show", value === "all" ? "all" : "")
              }
            />
          )}
          {isEnabled && (
            <Button
              leftSection={<IconPlus size={16} aria-hidden />}
              onClick={dialog.open}
            >
              New token
            </Button>
          )}
        </Group>
      </Group>
      {/* What they are for. */}
      <Text size="sm" c="dimmed">
        With a token, a script or program signs in to openBIS as you, without
        your password. It has all your rights.
      </Text>
      {isEnabled ? (
        <SortableTable
          data={rows}
          columns={columns}
          rowKey="id"
          showSearch={false}
          pageSize={100}
          emptyMessage="No access tokens"
        />
      ) : (
        <Alert color="gray" title="Access tokens are switched off">
          An administrator can allow them in the configuration of the openBIS
          server.
        </Alert>
      )}
      <NewTokenDialog
        opened={dialogOpened}
        maxValidity={maxValidity}
        onCreate={async (token) => {
          const result = await onCreate(token);
          // The list behind the dialog has it at once.
          if (result.ok) router.refresh();
          return result;
        }}
        onClose={dialog.close}
      />
      <RevokeTokenDialog
        token={revoking}
        onClose={() => setRevoking(null)}
        onRevoke={onRevoke}
        onDone={({ name }) => {
          setRevoking(null);
          notifications.show({
            icon: <IconCheck size={18} aria-hidden />,
            color: "success",
            message: `${name} revoked`,
          });
          router.refresh();
        }}
      />
    </Stack>
  );
}
