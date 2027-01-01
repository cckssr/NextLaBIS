import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, waitFor } from "storybook/test";

import { mockBrandLogo, mockWideBrandLogo } from "@/lib/mocks/mockBrandLogo";
import { AppLogo } from "./AppLogo";

const meta = {
  title: "Shared/AppLogo",
  component: AppLogo,
  args: { size: 28 },
} satisfies Meta<typeof AppLogo>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Without a logo in the branding folder: the icon of the app. */
export const Default: Story = {};

export const Branded: Story = {
  args: { logo: mockBrandLogo },
  play: async ({ canvasElement, globals }) => {
    const [light, dark] = canvasElement.querySelectorAll("img");
    const isDark = globals.theme === "dark";
    await expect(getComputedStyle(light).display === "none").toBe(isDark);
    await expect(getComputedStyle(dark).display === "none").toBe(!isDark);
  },
};

export const BrandedDark: Story = { ...Branded, globals: { theme: "dark" } };

/** Without `logo-dark`, both schemes show the same logo. */
export const SameLogoDark: Story = {
  args: { logo: { src: mockBrandLogo.src } },
  globals: { theme: "dark" },
  play: async ({ canvasElement }) => {
    const logo = canvasElement.querySelector("img");
    await expect(logo).toBeVisible();
  },
};

/** A wide logo gets smaller instead of taking the whole header. */
export const Wide: Story = {
  args: { logo: mockWideBrandLogo },
  play: async ({ canvasElement }) => {
    const logo = canvasElement.querySelector("img")!;
    await waitFor(() => expect(logo.complete).toBe(true));
    await expect(logo.getBoundingClientRect().width).toBeLessThanOrEqual(112);
  },
};
