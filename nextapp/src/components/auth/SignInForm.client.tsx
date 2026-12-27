"use client";

import {
  Alert,
  Button,
  Container,
  Group,
  PasswordInput,
  Stack,
  Text,
  TextInput,
  Title,
} from "@mantine/core";
import { IconNotebook } from "@tabler/icons-react";
import { useRef, useState, type SubmitEvent } from "react";

import {
  signIn,
  type Credentials,
  type SignInFailure,
} from "@/lib/auth/sessionRequests";

const MESSAGES: Record<SignInFailure, string> = {
  rejected: "User or password is wrong.",
  unavailable: "openBIS does not answer. Try again in a minute.",
};

export interface SignInFormProps {
  /** Name of the app, the heading of the page. */
  title: string;
  /** Host of the openBIS server, so users see which account is meant. */
  serverName: string;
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
  serverName,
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
    <Container component="main" size={400} py="xl">
      {/* `post`: sent before the page is ready, a form would otherwise write
          the password into the address. */}
      <form method="post" onSubmit={handleSubmit}>
        <Stack>
          {/* App and openBIS server. */}
          <Group gap="xs" wrap="nowrap">
            <IconNotebook size={25} stroke={1.5} aria-hidden />
            <Title order={1}>{title}</Title>
          </Group>
          <Text c="dimmed" style={{ overflowWrap: "anywhere" }}>
            Sign in with your openBIS account on {serverName}.
          </Text>

          {/* Why the last try failed. */}
          {failure && (
            <Alert color="danger" role="alert">
              {MESSAGES[failure]}
            </Alert>
          )}

          {/* The names let password managers fill in the fields. */}
          <TextInput
            label="User"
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
        </Stack>
      </form>
    </Container>
  );
}
