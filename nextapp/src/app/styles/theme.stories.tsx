import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Alert, Anchor, Card, Stack, Text, TextInput } from "@mantine/core";
import { expect } from "storybook/test";

/**
 * Text that uses the dimmed and error colours, on the body and on a card.
 * `.storybook/preview.ts` wraps every story in the app's ThemeProvider
 * (theme-provider.client.tsx); this story shows the text colours it sets.
 * Switch the toolbar theme for dark mode.
 */
function ColourSamples() {
  return (
    <Stack maw={360}>
      <Text c="dimmed" size="xs">
        Dimmed text at 12 px, e.g. a modification date
      </Text>
      <TextInput
        label="Field with hint"
        description="Hint text below the label"
        defaultValue="value"
      />
      <TextInput
        label="Field with error"
        error="Error text below the field"
        defaultValue="invalid"
      />
      <Alert color="danger" title="danger">
        Errors and failed actions
      </Alert>
      <Alert color="warning" title="warning">
        Something the user has to decide or should know
      </Alert>
      <Alert color="success" title="success">
        Something the user started has worked
      </Alert>
      <Text c="danger" size="xs">
        Danger text, e.g. a field that needs attention
      </Text>
      <Text c="warning" size="xs">
        Warning text, e.g. a value that someone else changed
      </Text>
      <Text size="sm">
        A <Anchor href="#link">link</Anchor> in a text
      </Text>
      <Card withBorder bg="var(--mantine-color-default-hover)">
        <Text c="dimmed" size="xs">
          Dimmed text on a grey surface
        </Text>
      </Card>
    </Stack>
  );
}

const meta = {
  title: "App/Theme",
  component: ColourSamples,
  parameters: { layout: "padded" },
} satisfies Meta<typeof ColourSamples>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Hint, error and dimmed text with the readable colours. */
export const TextColours: Story = {
  play: async ({ canvas, globals }) => {
    const hint = canvas.getByText("Hint text below the label");
    const error = canvas.getByText("Error text below the field");
    const dark = globals.theme === "dark";
    // #666e76 / #a6a6a6 and danger-7 / danger-3, see theme-provider.client.tsx
    await expect(getComputedStyle(hint).color).toBe(
      dark ? "rgb(166, 166, 166)" : "rgb(102, 110, 118)",
    );
    await expect(getComputedStyle(error).color).toBe(
      dark ? "rgb(236, 119, 126)" : "rgb(201, 26, 37)",
    );
    await expect(getComputedStyle(canvas.getByText(/^Danger text/)).color).toBe(
      getComputedStyle(error).color,
    );
    // warning-9 / warning-4
    await expect(
      getComputedStyle(canvas.getByText(/^Warning text/)).color,
    ).toBe(dark ? "rgb(252, 161, 58)" : "rgb(175, 90, 0)");
  },
};

/** Same samples in the dark scheme. */
export const TextColoursDark: Story = {
  ...TextColours,
  globals: { theme: "dark" },
};
