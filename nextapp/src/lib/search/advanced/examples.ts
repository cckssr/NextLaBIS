/** Examples of advanced searches; a test checks that openBIS can do them. */
export const ADVANCED_EXAMPLES = [
  {
    label: "Changed by me in the last 7 days",
    where: "modified last 7 day and changedBy is @me",
  },
  {
    label: "Codes with a pattern: starts with QD, ends with 01",
    where: "code like QD*01",
  },
  { label: "Without a name", where: "name is empty" },
  {
    label: "With a parent that was created this year",
    where: "parent (created this year)",
  },
  {
    label: "In no collection, or not changed for a year",
    where: "collection is empty or modified not last 1 year",
  },
] as const;
