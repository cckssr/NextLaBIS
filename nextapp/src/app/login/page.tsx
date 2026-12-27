import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { Center } from "@mantine/core";

import { metadata as appMetadata } from "@/app/layout";
import { SignInForm } from "@/components/auth/SignInForm.client";
import { getLoginInfo } from "@/lib/auth/getLoginInfo";
import { getSession } from "@/lib/auth/getSession";
import { toReturnPath } from "@/lib/auth/returnPath";
import { getOpenbisServer } from "@/lib/openbis/getOpenbisServer";

export const metadata: Metadata = { title: "Sign in" };

/** What `loginHref` writes. */
export interface LoginPageProps {
  searchParams: Promise<{ from?: string | string[] }>;
}

/** Only with openBIS configured; mock data needs no login. */
export default async function LoginPage({ searchParams }: LoginPageProps) {
  const returnPath = toReturnPath((await searchParams).from);
  const server = getOpenbisServer();
  if (!server || (await getSession())) redirect(returnPath);
  return (
    <Center component="main" mih="100dvh">
      <SignInForm
        title={appMetadata.title.default}
        serverName={new URL(server.baseUrl).host}
        info={getLoginInfo()}
        returnPath={returnPath}
      />
    </Center>
  );
}
