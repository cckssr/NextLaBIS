"use client";

import {
  Alert,
  Anchor,
  Button,
  Container,
  Group,
  PasswordInput,
  Stack,
  Text,
  TextInput,
  Title,
} from "@mantine/core";
import { useRef, useState, type SubmitEvent } from "react";

import { AppLogo } from "@/components/shared/AppLogo/AppLogo";
import { OperatorLinks } from "@/components/shared/OperatorInfo/OperatorLinks";
import { OperatorNotice } from "@/components/shared/OperatorInfo/OperatorNotice";
import type { LoginInfo } from "@/lib/auth/model";
import {
  signIn,
  type Credentials,
  type SignInFailure,
} from "@/lib/auth/sessionRequests";
import type { BrandLogo } from "@/lib/branding/model";
import type { OperatorLink } from "@/lib/config/model";

const MESSAGES: Record<SignInFailure, string> = {
  rejected: "User or password is wrong.",
  unavailable: "openBIS does not answer. Try again in a minute.",
  unsupported:
    "NextLaBIS does not support the version of this openBIS server. It needs openBIS 20.10 or 7.",
};

export interface SignInFormProps {
  /** Name of the app, the heading of the page. */
  title: string;
  /** Logo of the operator. @default the icon of the app */
  logo?: BrandLogo;
  /** What the operator wants to tell all users. */
  notice?: string;
  /** Links of the operator, e.g. to the imprint. */
  links?: readonly OperatorLink[];
  /** Host of the openBIS server, so users see which account is meant. */
  serverName: string;
  /** What this installation adds: a contact and a message. */
  info?: LoginInfo;
  /** Page to open afterwards. */
  returnPath: string;
  /**
   * Signs in and opens the page. Resolves with the reason if it failed.
   * @default signIn
   */
  onSignIn?: (
    credentials: Credentials,
    returnPath: string,
  ) => Promise<SignInFailure | null>;
}

/** Login with the account of the openBIS server. */
export function SignInForm({
  title,
  logo,
  notice,
  links = [],
  serverName,
  info = {},
  returnPath,
  onSignIn = signIn,
}: SignInFormProps) {
  const [isPending, setIsPending] = useState(false);
  const [failure, setFailure] = useState<SignInFailure | null>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setIsPending(true);
    setFailure(null);
    const result = await onSignIn(
      {
        userId: String(data.get("username")).trim(),
        password: String(data.get("password")),
      },
      returnPath,
    );
    // The button keeps its state while the next page loads.
    if (!result) return;
    setIsPending(false);
    setFailure(result);
    if (result === "rejected") passwordRef.current?.select();
  }

  return (
    <Container w="100%" size={400} py="xl">
      {/* `post`: sent before the page is ready, a form would otherwise write
          the password into the address. */}
      <form method="post" onSubmit={handleSubmit}>
        <Stack>
          {/* App and openBIS server. */}
          <Group gap="xs" wrap="nowrap" justify="center">
            <AppLogo logo={logo} size={30} />
            <Title order={1}>{title}</Title>
          </Group>

          {/* What the operator wants to tell all users. */}
          {notice && <OperatorNotice message={notice} />}

          {/* Invitation message or standard message. */}
          {info.message ? (
            <Text
              ta="center"
              style={{ overflowWrap: "anywhere", whiteSpace: "pre-line" }}
            >
              {info.message}
            </Text>
          ) : (
            <Text c="dimmed" style={{ overflowWrap: "anywhere" }}>
              Sign in with your openBIS account on {serverName}.
            </Text>
          )}
          {/* The names let password managers fill in the fields. */}
          <TextInput
            label="User-ID"
            name="username"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            required
            autoFocus
          />
          <PasswordInput
            ref={passwordRef}
            label="Password"
            name="password"
            autoComplete="current-password"
            required
          />
          <Button type="submit" loading={isPending}>
            Sign in
          </Button>
          {/* Why the last try failed. */}
          {failure && (
            <Alert color="danger" role="alert">
              {MESSAGES[failure]}
            </Alert>
          )}

          {/* Contact information. */}
          {info.contactEmail && (
            <Text
              size="sm"
              c="dimmed"
              ta="center"
              style={{ overflowWrap: "anywhere" }}
            >
              Problems signing in? Contact{" "}
              <Anchor href={`mailto:${info.contactEmail}`} underline="always">
                {info.contactEmail}
              </Anchor>
            </Text>
          )}

          {/* Imprint, privacy, and help. */}
          {links.length > 0 && <OperatorLinks links={links} />}
        </Stack>
      </form>
    </Container>
  );
}
