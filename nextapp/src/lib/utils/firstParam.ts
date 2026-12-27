/** The value of a search parameter; one that is given twice counts once. */
export const firstParam = (value?: string | string[]) =>
  Array.isArray(value) ? value[0] : value;
