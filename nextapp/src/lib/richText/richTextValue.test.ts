import { describe, expect, it } from "vitest";

import { isHtml, isRichTextProperty, toPlainText } from "./richTextValue";
import { toViewHtml } from "./safeHtml";

describe("isHtml", () => {
  it.each(["<p>a</p>", "a<br/>b", '<P CLASS="x">'])("finds %j", (text) => {
    expect(isHtml(text)).toBe(true);
  });

  it.each(["T<300 K, p>5 bar", "<unknown>", "a < b > c", "R&D"])(
    "does not mistake %j",
    (text) => {
      expect(isHtml(text)).toBe(false);
    },
  );
});

describe("toPlainText", () => {
  it("has one line per block and none for empty ones", () => {
    expect(
      toPlainText(
        "<h2>Result</h2>\n<p>T &lt; 5&nbsp;K<br>ok</p><p>&nbsp;</p><ul><li>a<ul><li>b</li></ul></li></ul>",
      ),
    ).toBe("Result\nT < 5 K\nok\na\nb");
  });

  it("separates cells and names images", () => {
    expect(
      toPlainText(
        '<table><tr><td>1</td><td>2</td></tr></table><img src="x" alt="Gel">',
      ),
    ).toBe("1\t2\nGel");
  });

  it("leaves plain text alone", () => {
    expect(toPlainText("a < b\n  c")).toBe("a < b\n  c");
  });
});

describe("toViewHtml", () => {
  it.each([
    ["scripts", "<p>a</p><script>alert(1)</script>", "<p>a</p>"],
    ["event handlers", '<p onclick="x()">a</p>', "<p>a</p>"],
    [
      "script links",
      '<a href="javascript:x()">a</a>',
      '<a target="_blank" rel="noopener noreferrer">a</a>',
    ],
    [
      "loading styles",
      '<p style="background-color:url(//x.org)">a</p>',
      "<p>a</p>",
    ],
    [
      "styles that move content",
      '<p style="position:fixed;color:red">a</p>',
      '<p style="color:red">a</p>',
    ],
    ["other classes", '<p class="MsoNormal">a</p>', "<p>a</p>"],
  ])("removes %s", (_name, stored, shown) => {
    expect(toViewHtml(stored)).toBe(shown);
  });

  it("shows embedded media as a link", () => {
    expect(
      toViewHtml(
        '<figure class="media"><oembed url="https://x.org/?a=1&amp;b=2"></oembed></figure>',
      ),
    ).toBe(
      '<figure class="media"><a href="https://x.org/?a=1&amp;b=2" target="_blank" rel="noopener noreferrer">https://x.org/?a=1&amp;b=2</a></figure>',
    );
  });

  it("shows markup in a media address as text", () => {
    expect(
      toViewHtml('<oembed url="https://x.org/&lt;img src=x onerror=y&gt;">'),
    ).not.toContain("<img");
  });

  it("does not make a link of a dangerous media address", () => {
    expect(toViewHtml('<oembed url="javascript:x()"></oembed>')).not.toContain(
      "href",
    );
  });

  it("shows plain text as typed", () => {
    expect(toViewHtml("T<300 K\n<b")).toBe("<p>T&lt;300 K<br>&lt;b</p>");
  });
});

describe("isRichTextProperty", () => {
  const type = { code: "NOTES", label: "Notes" };
  const metaData = { custom_widget: "Word Processor" };

  it("needs both the widget and the data type", () => {
    expect(
      isRichTextProperty({ ...type, dataType: "MULTILINE_VARCHAR", metaData }),
    ).toBe(true);
    expect(isRichTextProperty({ ...type, dataType: "MULTILINE_VARCHAR" })).toBe(
      false,
    );
    expect(isRichTextProperty({ ...type, dataType: "XML", metaData })).toBe(
      false,
    );
  });
});
