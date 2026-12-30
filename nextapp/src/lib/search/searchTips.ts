/** Where a search looks. */
export const SEARCHED_FIELDS =
  "Searches all fields, also the properties, but not tags and files.";

/** Examples of searches; a test checks that they work as described. */
export const SEARCH_TIPS = [
  { example: "cdse quantum", tip: "Both words, in any order and place" },
  { example: '"quantum dot"', tip: "Exactly this text, with its signs" },
  { example: "spectro", tip: "Any part of a word, e.g. of “spectrometer”" },
  { example: "B1_001", tip: "Any part of a code or name" },
  { example: "/LAB/EQUIPMENT", tip: "Everything in a space or project" },
] as const;
