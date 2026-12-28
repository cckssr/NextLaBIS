import { describe, expect, it } from "vitest";

import {
  appendComment,
  normalizeCommentText,
  parseCommentLog,
} from "./commentLog";

const date = new Date(1764579600000);
const entry =
  '<commentEntry date="1764579600000" person="jdoe">First</commentEntry>';
const first = { date, userId: "jdoe", text: "First" };
const added = { date: new Date(1764579700000), userId: "admin", text: "Next" };

describe("parseCommentLog", () => {
  it.each([undefined, null, "", "<root></root>", "<root/>"])(
    "finds no comments in %j",
    (raw) => expect(parseCommentLog(raw)).toEqual([]),
  );

  it("reads the comments in their order", () => {
    const raw = `<?xml version="1.0"?>\n<root>\n  ${entry}\n  <commentEntry person='a&amp;b' date="1"></commentEntry><commentEntry date="2" person="c"/>\n</root>`;
    expect(parseCommentLog(raw)).toEqual([
      first,
      { date: new Date(1), userId: "a&b", text: "" },
      { date: new Date(2), userId: "c", text: "" },
    ]);
  });

  it("decodes the text and keeps its line breaks", () => {
    const raw = `<root><commentEntry date="1" person="a">x &lt; 5 &amp;&#10;y<![CDATA[ <b>]]><!-- no --></commentEntry></root>`;
    expect(parseCommentLog(raw)?.[0].text).toBe("x < 5 &\ny <b>");
  });

  it("shows entries without a valid date or user", () => {
    const raw = `<root><commentEntry date="soon">a</commentEntry><commentEntry date="1e30" person="">b</commentEntry></root>`;
    expect(parseCommentLog(raw)).toEqual([
      { date: null, userId: null, text: "a" },
      { date: null, userId: null, text: "b" },
    ]);
  });

  it.each([
    "<root><commentEntry>",
    "Just a text",
    "<table><row/></table>",
    ["<root/>"],
  ])("does not take %j for a comment log", (raw) =>
    expect(parseCommentLog(raw)).toBeNull(),
  );
});

describe("appendComment", () => {
  it("writes what the ELN writes", () => {
    const value =
      '<root><commentEntry date="1764579700000" person="admin">Next</commentEntry></root>';
    for (const raw of [undefined, null, "", "<root/>", "<root></root>"])
      expect(appendComment(raw, added)).toBe(value);
  });

  it("keeps the stored text as it is", () => {
    const raw = `<?xml version="1.0"?>\n<root>\n  <commentEntry person='x' date="1" other="1">a &#38; b</commentEntry><!-- </root> -->\n</root>\n`;
    const value = appendComment(raw, added);
    expect(
      value?.replace(/<commentEntry date="17.*?<\/commentEntry>/, ""),
    ).toBe(raw);
    expect(parseCommentLog(value)).toHaveLength(2);
  });

  it("gives back the same text, in one text node for the ELN", () => {
    const text = 'if a < b && c > "d":\n  </root> <b>é 🙂</b> $& $1';
    const value = appendComment(`<root>${entry}</root>`, { ...added, text });
    expect(value).toContain("&lt;/root&gt;");
    expect(value).not.toContain("CDATA");
    expect(parseCommentLog(value)).toEqual([first, { ...added, text }]);
  });

  it.each([
    "<root><commentEntry>",
    "Just a text",
    "<table/>",
    // The end of the root cannot be found with certainty.
    "<root></root><!-- </root> -->",
  ])("refuses to change %j", (raw) =>
    expect(appendComment(raw, added)).toBeNull(),
  );
});

it("removes what XML cannot contain", () => {
  expect(normalizeCommentText(" a\u0000\u000bb\r\nc\ud800 \n")).toBe("ab\nc");
  expect(normalizeCommentText("\u0007 ")).toBe("");
});
