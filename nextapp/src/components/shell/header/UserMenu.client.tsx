"use client";

import {
  Avatar,
  Menu,
  Text,
  UnstyledButton,
  VisuallyHidden,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { IconKey, IconLogout } from "@tabler/icons-react";
import Link from "next/link";
import { useState } from "react";

import { ACCESS_TOKENS_HREF } from "@/lib/accessTokens/accessToken";
import { signOut } from "@/lib/auth/sessionRequests";
import type { PersonRef } from "@/lib/model/OpenBISModel";
import { formatUserName } from "@/lib/utils/userFunctions";

export interface UserMenuProps {
  user: PersonRef;
  /** Of NextLaBIS, for questions to the support. */
  version?: string;
  /** Rejects if the user is still signed in. @default signOut */
  onSignOut?: () => Promise<void>;
}

/** The user who is signed in, with a menu for the account. */
export function UserMenu({
  user,
  version,
  onSignOut = signOut,
}: UserMenuProps) {
  const [isPending, setIsPending] = useState(false);
  const name = formatUserName(user);

  async function handleSignOut() {
    setIsPending(true);
    try {
      await onSignOut();
    } catch {
      setIsPending(false);
      notifications.show({
        color: "danger",
        message: "You are still signed in, because the server did not answer.",
      });
    }
  }

  return (
    <Menu position="bottom-end">
      {/* Name on wide screens, only the initials on small ones. */}
      <Menu.Target>
        <UnstyledButton
          display="flex"
          style={{ alignItems: "center", gap: "var(--mantine-spacing-md)" }}
        >
          <VisuallyHidden>Account of {name}</VisuallyHidden>
          <Text
            size="sm"
            c="dimmed"
            maw={240}
            truncate
            visibleFrom="lg"
            aria-hidden
          >
            {name}
          </Text>
          <Avatar name={name} size="md" aria-hidden />
        </UnstyledButton>
      </Menu.Target>
      <Menu.Dropdown>
        {/* Which account it is; people can have several with the same name. */}
        <Menu.Label>
          {name === user.userId ? name : `${name} (${user.userId})`}
        </Menu.Label>
        <Menu.Item
          component={Link}
          href={ACCESS_TOKENS_HREF}
          leftSection={<IconKey size={16} aria-hidden />}
        >
          Access tokens
        </Menu.Item>
        <Menu.Item
          leftSection={<IconLogout size={16} aria-hidden />}
          onClick={handleSignOut}
          disabled={isPending}
        >
          Sign out
        </Menu.Item>
        {/* The installation itself can have another name than NextLaBIS. */}
        {version && (
          <>
            <Menu.Divider />
            <Menu.Label>NextLaBIS {version}</Menu.Label>
          </>
        )}
      </Menu.Dropdown>
    </Menu>
  );
}
