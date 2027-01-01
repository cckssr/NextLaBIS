import { expect, it } from "vitest";

import { createBrandColor } from "./createBrandColor";
import { parseThemeFile } from "./parseThemeFile";

const parse = (json: unknown) => parseThemeFile(JSON.stringify(json));

it("reads every entry", () => {
  const { theme, problems } = parse({
    version: 1,
    colors: {
      action: "#0b6e6e",
      accent: { light: "#0b6e6e", dark: "#5cc2c2" },
    },
    fontFamily: "Nunito, sans-serif",
    headingFontFamily: '"Source Serif 4", serif',
    radius: "sm",
  });
  expect(problems).toEqual([]);
  expect(theme.action?.light.filled).toBe("#0b6e6e");
  expect(theme.accent).toEqual(
    createBrandColor({
      light: "#0b6e6e",
      dark: "#5cc2c2",
      hasWhiteMarks: true,
    }),
  );
  expect(theme).toMatchObject({
    fontFamily: "Nunito, sans-serif",
    headingFontFamily: '"Source Serif 4", serif',
    radius: "sm",
  });
});

it("changes nothing that is not in the file", () => {
  expect(parse({ version: 1 })).toEqual({ theme: {}, problems: [] });
});

it("uses the font of the text for headings, too", () => {
  const { theme } = parse({ version: 1, fontFamily: "Nunito" });
  expect(theme.headingFontFamily).toBe("Nunito");
});

it("reads square corners", () => {
  expect(parse({ version: 1, radius: "none" }).theme.radius).toBe(0);
});

it.each(['{ "colors": ', "", "[]", "null", '"text"'])(
  "reports a file that is no JSON object: %s",
  (text) => {
    const { theme, problems } = parseThemeFile(text);
    expect(theme).toEqual({});
    expect(problems).toHaveLength(1);
  },
);

it("leaves out what is invalid and keeps the rest", () => {
  const { theme, problems } = parse({
    version: 1,
    colors: { action: "teal", accent: { dark: "#5cc2c2" }, danger: "#f00" },
    fontFamily: "x; } body { display: none",
    radius: 12,
    logo: "a.svg",
  });
  expect(theme).toEqual({});
  expect(problems.join("\n")).toMatch(
    /"logo"[^]*"colors.danger"[^]*"colors.action"[^]*"colors.accent"[^]*"fontFamily"[^]*"radius"/,
  );
});

it("still reads a file of another version", () => {
  const { theme, problems } = parse({ version: 2, radius: "xl" });
  expect(theme.radius).toBe("xl");
  expect(problems).toEqual([expect.stringContaining('"version"')]);
});

it.each([
  ["#c50e1f", 1],
  ["#e22732", 1],
  ["#ff8800", 0],
  ["#7a2e8e", 0],
  ["#4a4040", 0],
])("warns about a red main button: %s", (action, count) => {
  const { theme, problems } = parse({ version: 1, colors: { action } });
  expect(theme.action).toBeDefined();
  expect(problems).toHaveLength(count);
});
