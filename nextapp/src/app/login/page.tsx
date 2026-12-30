import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { Center } from "@mantine/core";

import { SignInForm } from "@/components/auth/SignInForm.client";
import { getSession } from "@/lib/auth/getSession";
import { toReturnPath } from "@/lib/auth/returnPath";
import { getBrandFiles } from "@/lib/branding/getBrandFiles";
import { getNotice } from "@/lib/branding/getNotice";
import { getAppConfig } from "@/lib/config/getAppConfig";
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
  const { title, login, links } = await getAppConfig();
  const { logo } = await getBrandFiles();
  const notice = await getNotice();
  return (
    <Center component="main" mih="100dvh">
      <SignInForm
        title={title}
        logo={logo}
        notice={notice}
        links={links}
        serverName={new URL(server.baseUrl).host}
        info={login}
        returnPath={returnPath}
      />
    </Center>
  );
}
