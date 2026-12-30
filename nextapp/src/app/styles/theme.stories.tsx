import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Alert, Anchor, Card, Stack, Text, TextInput } from "@mantine/core";
import { expect } from "storybook/test";

import exampleCss from "../../../branding-example/custom.css?raw";
import exampleTheme from "../../../branding-example/theme.json";

import { parseThemeFile } from "@/lib/branding/parseThemeFile";
import {
  ColourRoles,
  ColourVariants,
  contrastOf,
  Palettes,
  Scales,
  Typography,
  type ColourRole,
} from "./theme-samples";

/** Palettes that `theme.ts` defines, with their use. */
const APP_PALETTES = {
  primary: "Neutral elements, e.g. checkboxes, selected days, and focus rings",
  action: "Filled buttons, i.e. the main action",
  danger: "Errors and failed actions",
  warning: "Something the user has to decide or should know",
  success: "Something the user started has worked",
  sidebar: "Reserved for the navigation at the side",
};

/** Palettes that come with Mantine. */
const MANTINE_PALETTES = [
  "gray",
  "dark",
  "red",
  "pink",
  "grape",
  "violet",
  "indigo",
  "blue",
  "cyan",
  "teal",
  "green",
  "lime",
  "yellow",
  "orange",
];

const COLOUR_ROLES: readonly ColourRole[] = [
  { code: "(default)", variable: "text", use: "Text", isText: true },
  {
    code: 'c="dimmed"',
    variable: "dimmed",
    use: "Secondary text",
    isText: true,
  },
  {
    code: 'c="danger"',
    variable: "danger-text",
    use: "Errors, also those below an input",
    isText: true,
  },
  {
    code: 'c="warning"',
    variable: "warning-text",
    use: "Conflicts and notes to consider",
    isText: true,
  },
  { code: "body", variable: "body", use: "Background of the page" },
  {
    code: "default",
    variable: "default",
    use: "Background of inputs and default buttons",
  },
  {
    code: "default-hover",
    variable: "default-hover",
    use: "Background under the pointer",
  },
  {
    code: "default-border",
    variable: "default-border",
    use: "Borders and lines",
  },
];

/** The colours in components: hints, errors, alerts, links, and grey surfaces. */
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
        variant="filled"
        aria-label="Field with placeholder"
        placeholder="Placeholder"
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
  // theme.mdx is the docs page.
  tags: ["!autodocs"],
} satisfies Meta<typeof ColourSamples>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Palettes of the app, defined in `theme.ts`. */
export const AppPalettes: Story = {
  render: () => (
    <Palettes names={Object.keys(APP_PALETTES)} uses={APP_PALETTES} />
  ),
};

/** Palettes of Mantine, for colours that distinguish categories. */
export const MantinePalettes: Story = {
  render: () => <Palettes names={MANTINE_PALETTES} />,
};

/** Colours that change with the scheme; components use them by name. */
export const Roles: Story = {
  render: () => <ColourRoles roles={COLOUR_ROLES} />,
};

export const RolesDark: Story = { ...Roles, globals: { theme: "dark" } };

/** Every sample with text reaches the contrast of 4.5 : 1. */
export const Variants: Story = {
  render: () => (
    <ColourVariants
      colors={[
        "action",
        "primary",
        "danger",
        "warning",
        "success",
        "gray",
        "teal",
      ]}
      areaOnly={["warning", "success", "gray", "teal"]}
    />
  ),
  play: async ({ canvasElement }) => {
    const labels = canvasElement.querySelectorAll(".mantine-Badge-root");
    await expect(labels).toHaveLength(17);
    const page = getComputedStyle(document.body).backgroundColor;
    for (const label of labels) {
      const { color, backgroundColor } = getComputedStyle(label);
      const isOutline = label.getAttribute("data-variant") === "outline";
      await expect(
        contrastOf(color, isOutline ? page : backgroundColor),
      ).toBeGreaterThanOrEqual(4.5);
    }
  },
};

export const VariantsDark: Story = { ...Variants, globals: { theme: "dark" } };

const withBrand = (json: unknown) => ({
  brand: parseThemeFile(JSON.stringify(json)).theme,
});

/** With the example of a branding folder, see `docs/modules/branding.md`. */
export const Branded: Story = {
  ...Variants,
  parameters: withBrand(exampleTheme),
  play: async (context) => {
    await Variants.play?.(context);
    const { fontFamily } = getComputedStyle(document.body);
    await expect(fontFamily).toBe("Georgia, serif");
  },
};

export const BrandedDark: Story = { ...Branded, globals: { theme: "dark" } };

/** Light colours: black text on the button, and a darker accent. */
export const BrandedYellow: Story = {
  ...Variants,
  parameters: withBrand({
    version: 1,
    colors: { action: "#ffcc00", accent: "#ffcc00" },
  }),
};

export const BrandedYellowDark: Story = {
  ...BrandedYellow,
  globals: { theme: "dark" },
};

/**
 * The variables that operators may set in `custom.css`. If one is missing, an
 * update has broken their files.
 */
export const BrandingVariables: Story = {
  render: () => <pre>{exampleCss}</pre>,
  play: async () => {
    const names = new Set(exampleCss.match(/--[\w-]+(?=:)/g));
    await expect(names.size).toBe(8);
    const root = getComputedStyle(document.documentElement);
    for (const name of names)
      await expect(root.getPropertyValue(name), name).not.toBe("");
  },
};

export const Fonts: Story = { render: () => <Typography /> };

export const Sizes: Story = { render: () => <Scales /> };

/** Hint, error and dimmed text with the readable colours. */
export const TextColours: Story = {
  play: async ({ canvas, globals }) => {
    const hint = canvas.getByText("Hint text below the label");
    const error = canvas.getByText("Error text below the field");
    const dark = globals.theme === "dark";
    // #616971 / #a6a6a6 and danger-7 / danger-3, see theme-provider.client.tsx
    await expect(getComputedStyle(hint).color).toBe(
      dark ? "rgb(166, 166, 166)" : "rgb(97, 105, 113)",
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

/** The border shows where an input is, and a ring which one has the focus. */
export const InputBorders: Story = {
  play: async ({ canvas, globals }) => {
    const input = canvas.getByLabelText("Field with hint");
    const invalid = canvas.getByLabelText("Field with error");
    const dark = globals.theme === "dark";
    // gray-6 / dark-2; an error keeps its colour.
    await expect(getComputedStyle(input).borderColor).toBe(
      dark ? "rgb(130, 130, 130)" : "rgb(134, 142, 150)",
    );
    await expect(getComputedStyle(invalid).borderColor).toBe(
      dark ? "rgb(236, 119, 126)" : "rgb(201, 26, 37)",
    );
    input.focus();
    await expect(getComputedStyle(input).outlineStyle).toBe("solid");
  },
};

export const InputBordersDark: Story = {
  ...InputBorders,
  globals: { theme: "dark" },
};

/** Placeholders are readable, also on the grey of the variant `filled`. */
export const Placeholder: Story = {
  play: async ({ canvas }) => {
    const input = canvas.getByLabelText("Field with placeholder");
    await expect(
      contrastOf(
        getComputedStyle(input, "::placeholder").color,
        getComputedStyle(input).backgroundColor,
      ),
    ).toBeGreaterThanOrEqual(4.5);
  },
};

export const PlaceholderDark: Story = {
  ...Placeholder,
  globals: { theme: "dark" },
};

/** Same samples in the dark scheme. */
export const TextColoursDark: Story = {
  ...TextColours,
  globals: { theme: "dark" },
};
