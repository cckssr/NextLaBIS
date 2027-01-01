// For more info, see https://github.com/storybookjs/eslint-plugin-storybook#configuration-flat-config-format
import storybook from "eslint-plugin-storybook";

import tseslint from "typescript-eslint";
import nextPlugin from "@next/eslint-plugin-next";

// Import rules between modules, see docs/modules/index.md. Each pattern
// matches the alias `@/` and relative paths. In flat config a later
// `no-restricted-imports` replaces an earlier one, so every block lists all
// patterns that apply to its files.
const AREAS = [
  "auth",
  "dashboard",
  "entities",
  "properties",
  "search",
  "settings",
  "shell",
];

/**
 * Import pattern for a component folder as sibling path, e.g. `../objects/…`
 * from inside components/entities.
 */
function siblingFolder(names) {
  return `^(\\.\\.\\/)+(${names.join("|")})(\\/|$)`;
}

/** Import pattern for a folder under src/, as alias or relative path. */
function srcFolder(folder) {
  const escaped = folder.replaceAll("/", "\\/");
  return `^(@\\/|(\\.\\.?\\/)+(.*\\/)?)${escaped}(\\/|$)`;
}

const libRules = [
  {
    regex: srcFolder("(components|app)"),
    message: "lib never imports from components or app.",
  },
];

const componentRules = [
  {
    regex: srcFolder("lib/mocks"),
    message: "Components get data as props; only stories import mocks.",
  },
  {
    regex: srcFolder("lib/openbis"),
    message: "Only domain functions in lib call openBIS.",
  },
  {
    regex: `${srcFolder("lib/[^/]+")}(get[A-Z][^/]*|mockProvider)$`,
    message:
      "Components never call a get… function or a mock provider; pages load the data.",
  },
  {
    regex: srcFolder("app"),
    message: "Components never import from app.",
  },
];

/**
 * Areas do not import each other; every area may use properties, and
 * properties itself may use no other area.
 */
function areaRules(area) {
  const others = AREAS.filter((a) => a !== area && a !== "properties");
  const message =
    "Area folders do not import from each other; move shared parts to components/shared.";
  return [
    { regex: srcFolder(`components/(${others.join("|")})`), message },
    { regex: siblingFolder(others), message },
  ];
}

const importRules = [
  {
    files: ["src/lib/**/*.{ts,tsx}"],
    ignores: ["**/*.stories.tsx"],
    rules: { "no-restricted-imports": ["error", { patterns: libRules }] },
  },
  {
    files: ["src/components/shared/**/*.{ts,tsx}"],
    ignores: ["**/*.stories.tsx"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            ...componentRules,
            {
              regex: srcFolder(`components/(${AREAS.join("|")})`),
              message: "Shared components do not import from area folders.",
            },
            {
              regex: siblingFolder(AREAS),
              message: "Shared components do not import from area folders.",
            },
          ],
        },
      ],
    },
  },
  ...AREAS.map((area) => ({
    files: [`src/components/${area}/**/*.{ts,tsx}`],
    ignores: ["**/*.stories.tsx"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [...componentRules, ...areaRules(area)],
        },
      ],
    },
  })),
];

export default [
  {
    ignores: [".next/", "node_modules/", "dist/", "storybook-static/"],
  },
  ...tseslint.configs.recommended,
  {
    plugins: {
      "@next/next": nextPlugin,
    },
    rules: {
      ...nextPlugin.configs.recommended.rules,
      ...nextPlugin.configs["core-web-vitals"].rules,
    },
  },
  ...storybook.configs["flat/recommended"],
  ...importRules,
];
