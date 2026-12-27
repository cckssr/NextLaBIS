import { createTheme } from "@mantine/core";

import inputClasses from "./inputs.module.css";

/**
 * Mantine fills the keyboard-highlighted combobox option with the primary
 * colour and white text. The primary palette is grey, so dimmed secondary
 * text in an option (object name, term description) becomes unreadable.
 * Re-point both variables to a light fill with normal text instead.
 *
 * Plain objects, not `Select.extend(...)`: the theme is imported by the
 * Server Component layout, where Mantine components are client references
 * without `.extend` (build error otherwise).
 */
const readableOptionHighlight = {
  option: {
    "--mantine-primary-color-filled":
      "light-dark(var(--mantine-color-gray-2), var(--mantine-color-dark-5))",
    "--mantine-color-white": "var(--mantine-color-text)",
  },
};

const dialogHeader = { header: { role: "presentation" } };

export const theme = createTheme({
  // No animations for users who turned them off in their system.
  respectReducedMotion: true,

  primaryColor: "primary",
  // https://mantine.dev/colors-generator/
  colors: {
    primary: [
      "#f5f5f5",
      "#e7e7e7",
      "#cdcdcd",
      "#b2b2b2",
      "#9a9a9a",
      "#8b8b8b",
      "#848484",
      "#717171",
      "#656565",
      "#000000",
    ],

    sidebar: [
      "#ffffff",
      "#f5f5f5",
      "#ececec",
      "#e2e2e2",
      "#d9d9d9",
      "#cfcfcf",
      "#030213",
      "#02010f",
      "#01000b",
      "#000007",
    ],

    // Filled buttons, i.e. the main action: shades 6 and 7 (hover) are used in
    // light mode, 1 and 2 in dark mode, see `theme-provider.client.tsx`.
    action: [
      "#f5f5f5",
      "#e7e7e7",
      "#cdcdcd",
      "#b2b2b2",
      "#9a9a9a",
      "#717171",
      "#1f1f1f",
      "#3b3b3b",
      "#717171",
      "#656565",
    ],

    // Colours by meaning. Components use these names, not `red` or `yellow`.
    danger: [
      "#ffeaec",
      "#fcd4d7",
      "#f4a7ac",
      "#ec777e",
      "#e64f57",
      "#e3353f",
      "#e22732",
      "#c91a25",
      "#b41220",
      "#9e0419",
    ],
    warning: [
      "#fff4e1",
      "#ffe8cc",
      "#fed09b",
      "#fdb766",
      "#fca13a",
      "#fc931d",
      "#fc8a08",
      "#e17800",
      "#c86a00",
      "#af5a00",
    ],
    success: [
      "#effde7",
      "#e1f8d4",
      "#c3efab",
      "#a2e67e",
      "#87de58",
      "#75d93f",
      "#6bd731",
      "#59be23",
      "#4da91b",
      "#3d920d",
    ],
  },

  radius: {
    sm: "0.375rem",
    md: "0.5rem",
    lg: "0.625rem",
    xl: "0.75rem",
  },

  fontSizes: {
    sm: "14px",
    md: "14px",
  },

  headings: {
    fontWeight: "500",
    sizes: {
      h1: { fontSize: "2rem" },
      h2: { fontSize: "1.5rem" },
      h3: { fontSize: "1.25rem" },
    },
  },

  defaultRadius: "lg",

  components: {
    // The primary grey is too light for text, and its darkest shade is black
    // in dark mode, too; the underline marks the link.
    Anchor: {
      defaultProps: {
        c: "var(--mantine-color-text)",
        underline: "always",
      },
    },
    Autocomplete: { styles: readableOptionHighlight },
    Checkbox: { classNames: { input: inputClasses.checkbox } },
    Combobox: { styles: readableOptionHighlight },
    // Their header would count as another header of the page.
    Drawer: { defaultProps: { attributes: dialogHeader } },
    Input: {
      classNames: { wrapper: inputClasses.wrapper, input: inputClasses.input },
    },
    // An element in a menu that is no entry confuses screen readers.
    Menu: { defaultProps: { withInitialFocusPlaceholder: false } },
    Modal: { defaultProps: { attributes: dialogHeader } },
    MultiSelect: { styles: readableOptionHighlight },
    // Only what floats above the page has a shadow, also menus and pickers.
    Popover: { defaultProps: { shadow: "md" } },
    Select: { styles: readableOptionHighlight },
    TagsInput: { styles: readableOptionHighlight },
    // The close button is an icon; screen readers need its name.
    Notification: {
      defaultProps: {
        closeButtonProps: { "aria-label": "Close notification" },
      },
      // Below a title, Mantine takes a grey that is too light.
      styles: { description: { color: "var(--mantine-color-text)" } },
    },
    Button: {
      defaultProps: {
        color: "action",
      },
    },
  },
});
