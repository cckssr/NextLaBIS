import {
  Badge,
  Box,
  Code,
  ColorSwatch,
  Group,
  Paper,
  SimpleGrid,
  Stack,
  Table,
  Text,
  Title,
  useMantineTheme,
  type TitleOrder,
} from "@mantine/core";
import { useEffect, useRef, useState, type ReactNode } from "react";

/**
 * The parts of the Storybook page App/Theme. They read the theme and the
 * rendered colours at runtime, so the page always shows what the app uses.
 * Not part of the app: only `theme.stories.tsx` imports this file.
 */

type Rgb = readonly [number, number, number];

/** Any CSS colour as RGB; the canvas also resolves `color-mix()`. */
function toRgb(cssColor: string): Rgb {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1;
  const context = canvas.getContext("2d");
  if (!context) return [0, 0, 0];
  context.fillStyle = cssColor;
  context.fillRect(0, 0, 1, 1);
  const [red, green, blue] = context.getImageData(0, 0, 1, 1).data;
  return [red, green, blue];
}

function toHex(rgb: Rgb): string {
  return `#${rgb.map((part) => part.toString(16).padStart(2, "0")).join("")}`;
}

/** Relative luminance as WCAG 2 defines it. */
function luminance(rgb: Rgb): number {
  const [red, green, blue] = rgb.map((part) => {
    const value = part / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

/** Contrast of two CSS colours as WCAG 2 defines it, 1 to 21. */
export function contrastOf(first: string, second: string): number {
  const [dark, light] = [
    luminance(toRgb(first)),
    luminance(toRgb(second)),
  ].sort((a, b) => a - b);
  return (light + 0.05) / (dark + 0.05);
}

/** Rounded down, so that 4.49 does not read as the required 4.5. */
function formatContrast(contrast: number): string {
  return `${(Math.floor(contrast * 10) / 10).toFixed(1)} : 1`;
}

/**
 * Measures a rendered element, again after every change of the colour scheme.
 * Returns `null` until the first measurement.
 */
function useMeasured<T>(measure: (element: HTMLElement) => T) {
  const ref = useRef<HTMLDivElement>(null);
  const [result, setResult] = useState<T | null>(null);
  const measureRef = useRef(measure);

  useEffect(() => {
    const update = () => {
      if (ref.current) setResult(measureRef.current(ref.current));
    };
    update();
    // Mantine writes the scheme to the root element.
    const observer = new MutationObserver(update);
    observer.observe(document.documentElement, {
      attributeFilter: ["data-mantine-color-scheme"],
    });
    return () => observer.disconnect();
  }, []);

  return [ref, result] as const;
}

/** One palette: its name, what it is for, and its ten shades. */
function PaletteRow({ name, use }: { name: string; use?: string }) {
  const shades = useMantineTheme().colors[name];
  return (
    <Stack gap={4}>
      {/* Name and use. */}
      <Group gap="xs">
        <Text fw={500}>{name}</Text>
        {use && (
          <Text size="sm" c="dimmed">
            {use}
          </Text>
        )}
      </Group>
      {/* Shades 0 to 9 with their hex values. */}
      <SimpleGrid cols={{ base: 5, md: 10 }} spacing={4} verticalSpacing={4}>
        {shades.map((hex, shade) => (
          <Box
            key={shade}
            p="xs"
            bg={hex}
            bd="1px solid var(--mantine-color-default-border)"
            style={{ borderRadius: "var(--mantine-radius-sm)" }}
            // Whichever is easier to read on the shade.
            c={
              contrastOf(hex, "#fff") > contrastOf(hex, "#000")
                ? "#fff"
                : "#000"
            }
          >
            <Text size="xs" fw={500}>
              {shade}
            </Text>
            <Text size="xs" ff="monospace">
              {hex.toLowerCase()}
            </Text>
          </Box>
        ))}
      </SimpleGrid>
    </Stack>
  );
}

/** Palettes with their shades; `uses` maps names to a short explanation. */
export function Palettes({
  names,
  uses = {},
}: {
  names: readonly string[];
  uses?: Record<string, string>;
}) {
  return (
    <Stack gap="lg">
      {names.map((name) => (
        <PaletteRow key={name} name={name} use={uses[name]} />
      ))}
    </Stack>
  );
}

export interface ColourRole {
  /** What a component writes, e.g. `c="dimmed"`. */
  code: string;
  /** CSS variable without the prefix `--mantine-color-`. */
  variable: string;
  use: string;
  /** Text colours are measured against the page background. */
  isText?: boolean;
}

function ColourRoleRow({ code, variable, use, isText }: ColourRole) {
  const css = `var(--mantine-color-${variable})`;
  const [ref, measured] = useMeasured((element) => {
    const { color, backgroundColor } = getComputedStyle(element);
    return {
      hex: toHex(toRgb(color)),
      contrast: contrastOf(color, backgroundColor),
    };
  });
  return (
    <Table.Tr>
      {/* Sample; its colours are measured. */}
      <Table.Td>
        <Box ref={ref} c={css} bg="var(--mantine-color-body)">
          {isText ? <Text fw={500}>Text</Text> : <ColorSwatch color={css} />}
        </Box>
      </Table.Td>
      <Table.Td>
        <Code>{code}</Code>
      </Table.Td>
      <Table.Td>{use}</Table.Td>
      <Table.Td ff="monospace">{measured?.hex}</Table.Td>
      <Table.Td style={{ whiteSpace: "nowrap" }}>
        {isText && measured && formatContrast(measured.contrast)}
      </Table.Td>
    </Table.Tr>
  );
}

/** Colours by role, with the value and contrast in the current scheme. */
export function ColourRoles({ roles }: { roles: readonly ColourRole[] }) {
  return (
    <Table.ScrollContainer minWidth={640}>
      <Table>
        <Table.Thead>
          <Table.Tr>
            <Table.Th>Sample</Table.Th>
            <Table.Th>Name</Table.Th>
            <Table.Th>Use</Table.Th>
            <Table.Th>Value</Table.Th>
            <Table.Th>Contrast</Table.Th>
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {roles.map((role) => (
            <ColourRoleRow key={role.variable} {...role} />
          ))}
        </Table.Tbody>
      </Table>
    </Table.ScrollContainer>
  );
}

const VARIANTS = ["filled", "light", "outline"] as const;

/** A colour in one variant, with the contrast of its text. */
function VariantSample({
  color,
  variant,
  areaOnly,
}: {
  color: string;
  variant: (typeof VARIANTS)[number];
  areaOnly: boolean;
}) {
  const [ref, contrast] = useMeasured((element) => {
    const badge = element.querySelector(".mantine-Badge-root");
    if (!badge) return null;
    const style = getComputedStyle(badge);
    // An outline has no background of its own.
    const background =
      variant === "outline"
        ? getComputedStyle(document.body).backgroundColor
        : style.backgroundColor;
    return contrastOf(style.color, background);
  });
  if (areaOnly) {
    return (
      <Group gap="xs" wrap="nowrap">
        <Box
          w={56}
          h={26}
          bg={`var(--mantine-color-${color}-filled)`}
          style={{ borderRadius: "var(--mantine-radius-xl)" }}
        />
        <Text size="xs" c="dimmed">
          no text on it
        </Text>
      </Group>
    );
  }
  return (
    <Group ref={ref} gap="xs" wrap="nowrap">
      <Badge color={color} variant={variant} size="lg" tt="none" flex="none">
        {color}
      </Badge>
      <Text size="xs" c="dimmed" style={{ whiteSpace: "nowrap" }}>
        {contrast !== null && formatContrast(contrast)}
      </Text>
    </Group>
  );
}

/**
 * The variants of the colours that components use. `areaOnly` lists colours
 * whose filled variant is too light for white text.
 */
export function ColourVariants({
  colors,
  areaOnly,
}: {
  colors: readonly string[];
  areaOnly: readonly string[];
}) {
  return (
    <Table.ScrollContainer minWidth={560}>
      <Table withRowBorders={false}>
        <Table.Thead>
          <Table.Tr>
            {VARIANTS.map((variant) => (
              <Table.Th key={variant}>{variant}</Table.Th>
            ))}
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {colors.map((color) => (
            <Table.Tr key={color}>
              {VARIANTS.map((variant) => (
                <Table.Td key={variant}>
                  <VariantSample
                    color={color}
                    variant={variant}
                    areaOnly={variant === "filled" && areaOnly.includes(color)}
                  />
                </Table.Td>
              ))}
            </Table.Tr>
          ))}
        </Table.Tbody>
      </Table>
    </Table.ScrollContainer>
  );
}

/** Rows of a name, its value, and a sample. */
function ScaleTable({
  rows,
}: {
  rows: readonly { name: string; value: string; sample: ReactNode }[];
}) {
  return (
    <Table.ScrollContainer minWidth={480}>
      <Table>
        <Table.Thead>
          <Table.Tr>
            <Table.Th w={80}>Name</Table.Th>
            <Table.Th w={200}>Value</Table.Th>
            <Table.Th>Sample</Table.Th>
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {rows.map(({ name, value, sample }) => (
            <Table.Tr key={name}>
              <Table.Td>{name}</Table.Td>
              <Table.Td ff="monospace">{value}</Table.Td>
              <Table.Td>{sample}</Table.Td>
            </Table.Tr>
          ))}
        </Table.Tbody>
      </Table>
    </Table.ScrollContainer>
  );
}

/** Mantine scales its values with `calc(1rem * var(--mantine-scale))`. */
function plainValue(value: string): string {
  return value.replace(/calc\((\S+) \* var\(--mantine-scale\)\)/g, "$1");
}

/** Headings, text sizes, and the font for code. */
export function Typography() {
  const { headings, fontSizes } = useMantineTheme();
  return (
    <Stack gap="xl">
      {/* Headings. */}
      <ScaleTable
        rows={([1, 2, 3, 4, 5, 6] as TitleOrder[]).map((order) => ({
          name: `h${order}`,
          value: plainValue(headings.sizes[`h${order}`].fontSize),
          // Looks like the heading, but does not add one to the page.
          sample: (
            <Title order={order} role="presentation">
              Quantum dot synthesis
            </Title>
          ),
        }))}
      />
      {/* Text sizes. */}
      <ScaleTable
        rows={Object.entries(fontSizes).map(([size, value]) => ({
          name: size,
          value: plainValue(value),
          sample: <Text size={size}>Quantum dot synthesis</Text>,
        }))}
      />
      {/* Codes, identifiers, and source text. */}
      <Text ff="monospace">/LAB/QUANTUM_DOTS/BATCH_001</Text>
    </Stack>
  );
}

/** Spacing, corner radii, shadows, and breakpoints. */
export function Scales() {
  const { spacing, radius, shadows, breakpoints, defaultRadius } =
    useMantineTheme();
  return (
    <Stack gap="xl">
      {/* Spacing between and inside components. */}
      <div>
        <Text fw={500}>Spacing</Text>
        <ScaleTable
          rows={Object.entries(spacing).map(([name, value]) => ({
            name,
            value: plainValue(value),
            sample: (
              <Box w={value} h={16} bg="var(--mantine-color-primary-filled)" />
            ),
          }))}
        />
      </div>
      {/* Radius of the corners. */}
      <div>
        <Text fw={500}>Radius</Text>
        <ScaleTable
          rows={Object.entries(radius).map(([name, value]) => ({
            name: name === defaultRadius ? `${name} (default)` : name,
            value: plainValue(value),
            sample: <Paper withBorder radius={name} w={96} h={40} />,
          }))}
        />
      </div>
      {/* Shadows. */}
      <div>
        <Text fw={500} mb="sm">
          Shadows
        </Text>
        <Group gap="xl">
          {Object.keys(shadows).map((name) => (
            <Paper key={name} shadow={name} p="md" withBorder>
              {name}
            </Paper>
          ))}
        </Group>
      </div>
      {/* Screen widths at which layouts change. */}
      <div>
        <Text fw={500}>Breakpoints</Text>
        <ScaleTable
          rows={Object.entries(breakpoints).map(([name, value]) => ({
            name,
            value,
            sample: `from ${parseFloat(value) * 16} px`,
          }))}
        />
      </div>
    </Stack>
  );
}
