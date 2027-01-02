import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import { toOpenbisInfo } from "@/lib/settings/serverInfo";
import { ServerInfoPage } from "./ServerInfoPage.server";

const meta = {
  title: "Settings/ServerInfoPage",
  component: ServerInfoPage,
  args: {
    appVersion: "0.1.0",
    openbis: toOpenbisInfo({
      "openbis-version": "7.1.0",
      "api-version": "7.1",
      "authentication-service": "ldap-authentication-service",
      "openbis.support.email": "support@example.com",
      "archiving-configured": "false",
      "project-samples-enabled": "true",
      "create-continuous-sample-codes": "true",
      "personal-access-tokens-enabled": "true",
      "personal-access-tokens-max-validity-period": "2592000",
      "admin.sftp-port": "2222",
      "enabled-technologies": "xls-import, eln-lims, dataset-file-search",
    }),
  },
} satisfies Meta<typeof ServerInfoPage>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Valid for up to 30 days")).toBeVisible();
  },
};

/** openBIS 20.10 does not tell all of it. */
export const LittleKnown: Story = {
  args: {
    openbis: toOpenbisInfo({
      "openbis-version": "20.10.13.1",
      "api-version": "3.7",
      "personal-access-tokens-enabled": "false",
    }),
  },
};

export const MockData: Story = { args: { openbis: null } };
