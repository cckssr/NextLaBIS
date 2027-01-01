import { describe, expect, it } from "vitest";

import { getContrast } from "@/lib/utils/contrast";
import { createBrandColor, hexToRgb } from "./createBrandColor";

const contrast = (first: string, second: string) =>
  getContrast(hexToRgb(first), hexToRgb(second));

const COLORS = [
  "#0b6e6e",
  "#ffcc00",
  "#c50e1f",
  "#3aa0ff",
  "#8dc63f",
  "#808080",
  "#000",
  "#fff",
];

describe.each(COLORS)("createBrandColor(%s)", (color) => {
  it.each([false, true])("is readable, with white marks: %s", (marks) => {
    const brand = createBrandColor({ light: color, hasWhiteMarks: marks });
    for (const [shades, page] of [
      [brand.light, "#ffffff"],
      [brand.dark, "#242424"],
    ] as const) {
      for (const area of [shades.filled, shades.filledHover])
        expect(contrast(shades.onFilled, area)).toBeGreaterThanOrEqual(4.5);
      for (const area of [page, shades.tint, shades.tintHover])
        expect(contrast(shades.text, area)).toBeGreaterThanOrEqual(4.5);
      if (marks) expect(shades.onFilled).toBe("#ffffff");
    }
    expect(contrast(brand.dark.filled, "#242424")).toBeGreaterThanOrEqual(3);
  });
});

it("keeps the colour of the operator where it is readable", () => {
  const { palette, light, dark } = createBrandColor({
    light: "#0b6e6e",
    dark: "#5cc2c2",
  });
  expect(palette).toHaveLength(10);
  expect(palette[6]).toBe("#0b6e6e");
  expect(light.filled).toBe("#0b6e6e");
  expect(light.onFilled).toBe("#ffffff");
  expect(dark.filled).toBe("#5cc2c2");
  expect(dark.onFilled).toBe("#000000");
});

it("puts black text on a light colour instead of changing it", () => {
  const { light } = createBrandColor({ light: "#ffcc00" });
  expect(light).toMatchObject({ filled: "#ffcc00", onFilled: "#000000" });
});
