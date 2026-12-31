/**
 * Examples of advanced searches for objects, by topic. They need no type or
 * property of a certain lab. A test checks that openBIS can do them.
 */
export const ADVANCED_EXAMPLES: {
  topic: string;
  examples: { label: string; where: string }[];
}[] = [
  {
    topic: "People and time",
    examples: [
      {
        label: "Changed by me in the last 7 days",
        where: "modified last 7 day and changedBy is @me",
      },
      {
        label: "Created this week by somebody else",
        where: "created this week and by is not @me",
      },
      {
        label: "Created or changed by me, this month",
        where: "modified this month and (by is @me or changedBy is @me)",
      },
      {
        label: "Older than a year, but changed in the last 30 days",
        where: "created not last 1 year and modified last 30 day",
      },
    ],
  },
  {
    topic: "Texts and codes",
    examples: [
      {
        label: "One of two words, in any field",
        where: "any word toluene or any word ethanol",
      },
      {
        label: "Name with “film”, but without “test”",
        where: "name contains film and name not contains test",
      },
      {
        label: "Code starts with QD and ends with 01",
        where: "code like QD*01",
      },
      {
        label: "Several codes, e.g. pasted from a spreadsheet",
        where: "code in (QD_B1_001, QD_B1_002, QD_B1_003)",
      },
    ],
  },
  {
    topic: "Something is missing",
    examples: [
      { label: "Without a name", where: "name is empty" },
      {
        label: "In no collection, or not changed for a year",
        where: "collection is empty or modified not last 1 year",
      },
      {
        label: "Created by me, but without a name or a collection",
        where: "by is @me and (name is empty or collection is empty)",
      },
    ],
  },
  {
    topic: "Parents, children, and collections",
    examples: [
      {
        label: "With a parent that was created this year",
        where: "parent (created this year)",
      },
      {
        label: "Between two others: with a parent and a child",
        where: "parent () and child ()",
      },
      { label: "With a grandparent", where: "parent (parent ())" },
      {
        label: "In a collection that somebody else created",
        where: "collection (by is not @me)",
      },
    ],
  },
];
