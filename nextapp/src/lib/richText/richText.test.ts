// @vitest-environment jsdom
import { describe, expect, it } from "vitest";

import { findLostFormatting } from "./findLostFormatting";
import { preparePastedHtml, toStoredHtml } from "./storedHtml";
import { throughEditor } from "./throughEditor";

const lost = (stored: string) =>
  findLostFormatting(stored, throughEditor(stored));

const IMAGE = "/openbis/openbis/file-service/eln-lims/3b/a1/4b/x/y.png";

/** As CKEditor 5 v18, the editor of the ELN, writes them. */
const ELN_HTML = {
  marks:
    "<p>Hot <strong>bold</strong> <i>it</i> <u>u</u> <s>s</s> H<sub>2</sub>O 10<sup>-3</sup></p>",
  headings: "<h2>One</h2><h3>Two</h3><h4>Three</h4><p>Text</p>",
  "sizes and markers":
    '<p><span class="text-big">big</span> <mark class="marker-yellow">m</mark> <mark class="pen-red">p</mark></p>',
  "nested lists":
    "<ul><li>a<ol><li>b</li><li>c</li></ol></li><li>d</li></ul><ol><li>1</li></ol>",
  "a list item with two lines": "<ol><li>a<br>b</li></ol>",
  quote: "<blockquote><p>q</p><p>r</p></blockquote>",
  links:
    '<p>see <a href="https://example.org/a?b=1&amp;c=2">a page</a> or <a href="/openbis/webapp/eln-lims/?x=1">an entry</a></p>',
  table:
    '<figure class="table"><table><tbody><tr><td>a</td><td>b</td></tr><tr><td>&nbsp;</td><td><strong>d</strong></td></tr></tbody></table></figure>',
  "a table with headers":
    '<figure class="table"><table><thead><tr><th>a</th><th>b</th></tr></thead><tbody><tr><th>r</th><td>1</td></tr></tbody></table></figure>',
  "blocks in cells":
    '<figure class="table"><table><tbody><tr><td><p>x</p><p>y</p></td><td><ul><li>l</li></ul></td></tr></tbody></table></figure>',
  "an image with caption": `<figure class="image image-style-side"><img src="${IMAGE}" alt="Gel"><figcaption>Lane <strong>3</strong></figcaption></figure><p>t</p>`,
  "embedded media":
    '<figure class="media"><oembed url="https://example.org/video"></oembed></figure>',
  "blank lines": "<p>a</p><p>&nbsp;</p><p>b<br>c</p>",
  "several spaces": "<p>two&nbsp; spaces</p>",
  "special characters": "<p>R&amp;D, 3 &lt; 5 µm</p>",
};

describe("HTML of the ELN", () => {
  it.each(Object.entries(ELN_HTML))("keeps %s as written", (_name, html) => {
    expect(throughEditor(html)).toBe(html);
    expect(lost(html)).toEqual([]);
  });

  it.each([
    ["alignment", '<p style="text-align:center;">c</p>'],
    ["alignment of an item", '<ul><li style="text-align:center;">c</li></ul>'],
    [
      "colours and fonts",
      '<p><span style="background-color:hsl(60,75%,60%);color:#ff0000;font-family:Arial, sans-serif;">x</span></p>',
    ],
    [
      "styles of a table",
      '<figure class="table" style="width:50%;"><table style="border:2px solid red;"><tbody><tr><td style="background-color:yellow;" colspan="2">a</td></tr></tbody></table></figure>',
    ],
  ])("keeps %s", (_name, html) => {
    expect(lost(html)).toEqual([]);
  });
});

describe("HTML from other sources", () => {
  it.each([
    [
      "the document the ELN service wraps around a text",
      '<?xml version="1.0"?><html><head></head><body><p>Rich <b>text</b></p></body></html>',
      "<p>Rich <strong>text</strong></p>",
    ],
    [
      "line breaks between blocks",
      "<p>a</p>\n\n<div>b</div>\n",
      "<p>a</p><p>b</p>",
    ],
    [
      "an older table",
      '<table border="1"><tr><td>x</td><td></td></tr></table>',
      '<figure class="table"><table><tbody><tr><td>x</td><td>&nbsp;</td></tr></tbody></table></figure>',
    ],
    [
      "paragraphs in a list item",
      "<ul><li><p>a</p><p>b</p></li></ul>",
      "<ul><li>a<br>b</li></ul>",
    ],
    [
      "scripts, which are removed",
      "<p>a<script>alert(1)</script></p>",
      "<p>a</p>",
    ],
  ])("takes over %s", (_name, stored, expected) => {
    expect(throughEditor(stored)).toBe(expected);
    expect(lost(stored)).toEqual([]);
  });

  it("keeps the lines of a plain text", () => {
    expect(throughEditor("a < b\nc\n\nd")).toBe("<p>a &lt; b<br>c</p><p>d</p>");
  });

  it.each([
    ["<pre>x = 1</pre>", ["code"]],
    ["<p>run <code>ls</code></p>", ["code"]],
    ['<p style="margin-left:40px">x</p>', ["indentation"]],
    [
      '<iframe src="https://example.org"></iframe><p>x</p>',
      ["embedded content"],
    ],
    ["<dl><dt>t</dt><dd>d</dd></dl>", ["definition lists"]],
    [
      "<table><caption>T1</caption><tr><td>1</td></tr></table>",
      ["table captions"],
    ],
  ])("names what %s would lose", (stored, names) => {
    expect(lost(stored)).toEqual(names);
  });
});

describe("toStoredHtml", () => {
  it.each(["", "<p></p>", "<p> </p><p></p>"])("treats %j as unset", (html) => {
    expect(toStoredHtml(html)).toBeNull();
  });

  it("does not store the empty line the editor adds at the end", () => {
    expect(toStoredHtml("<p>a</p><p></p>")).toBe("<p>a</p>");
  });
});

describe("preparePastedHtml", () => {
  it("drops the look of another program, but not the meaning", () => {
    const { html } = preparePastedHtml(
      '<p style="color:red;font-weight:700;font-family:Calibri">a</p>',
    );
    expect(html).toBe('<p style="font-weight: 700;">a</p>');
  });

  it("removes the wrapper of Google Docs that is not bold", () => {
    expect(
      preparePastedHtml('<b style="font-weight:normal"><p>a</p></b>').html,
    ).toBe("<p>a</p>");
  });

  it("leaves out images that openBIS does not have", () => {
    const own = `<img src="${IMAGE}">`;
    expect(
      preparePastedHtml(`<p>a<img src="data:image/png;base64,AA">${own}</p>`),
    ).toEqual({ html: `<p>a${own}</p>`, droppedImages: 1 });
  });
});
