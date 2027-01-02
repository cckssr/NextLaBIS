import {
  Anchor,
  DataList,
  DataListItem,
  DataListItemLabel,
  DataListItemValue,
  Stack,
  Text,
  Title,
} from "@mantine/core";
import type { ReactNode } from "react";

import type { ServerInfo } from "@/lib/settings/serverInfo";
import { formatCount } from "@/lib/utils/pluralize";

/** A line of the list; what the server does not tell is left out. */
function Item({ label, children }: { label: string; children?: ReactNode }) {
  if (children === undefined || children === null) return null;
  return (
    <DataListItem>
      <DataListItemLabel>{label}</DataListItemLabel>
      <DataListItemValue maw="100%" style={{ overflowWrap: "anywhere" }}>
        {children}
      </DataListItemValue>
    </DataListItem>
  );
}

const yesNo = (value: boolean | null, yes = "Yes", no = "No") =>
  value === null ? null : value ? yes : no;

/** Versions and configuration of the server, as openBIS tells them to every user. */
export function ServerInfoPage({ appVersion, openbis }: ServerInfo) {
  return (
    <Stack gap="lg">
      <Title order={1} size="h2">
        About this server
      </Title>
      {/* What runs, and who helps. */}
      <DataList labelWidth={240}>
        <Item label="NextLaBIS">{appVersion}</Item>
        <Item label="openBIS">{openbis ? openbis.version : "Mock data"}</Item>
        <Item label="openBIS API">{openbis?.apiVersion}</Item>
        <Item label="Support">
          {openbis?.supportEmail && (
            <Anchor href={`mailto:${openbis.supportEmail}`} inherit>
              {openbis.supportEmail}
            </Anchor>
          )}
        </Item>
      </DataList>
      {openbis && (
        <>
          {/* What the operator has set. */}
          <Stack component="section" gap="xs">
            <Title order={2} size="h4">
              Configuration
            </Title>
            <DataList labelWidth={240}>
              <Item label="Login">{openbis.loginService}</Item>
              <Item label="Access tokens">
                {openbis.hasAccessTokens && openbis.accessTokenDays !== null
                  ? `Valid for up to ${formatCount(openbis.accessTokenDays, "day")}`
                  : yesNo(openbis.hasAccessTokens, "Possible", "Turned off")}
              </Item>
              <Item label="Archive for datasets">
                {yesNo(openbis.hasArchive, "Set up", "Not set up")}
              </Item>
              <Item label="Objects directly in projects">
                {yesNo(openbis.hasProjectObjects, "Possible", "Not possible")}
              </Item>
              <Item label="Numbers of objects without gaps">
                {yesNo(openbis.hasContinuousCodes)}
              </Item>
              <Item label="SFTP port">{openbis.sftpPort}</Item>
            </DataList>
          </Stack>
          {/* Parts of openBIS that are turned on. */}
          <Stack component="section" gap="xs">
            <Title order={2} size="h4">
              Plugins ({openbis.plugins.length})
            </Title>
            <Text size="sm">{openbis.plugins.join(", ") || "None"}</Text>
          </Stack>
        </>
      )}
    </Stack>
  );
}
