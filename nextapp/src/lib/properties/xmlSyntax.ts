/**
 * A small XML scanner for the XML property field: it splits a text into
 * tokens for syntax highlighting and checks that it is well-formed, in one
 * pass and without a dependency. Pure TypeScript, so the check gives the
 * same result on the server, in the browser and in tests (`DOMParser` exists
 * only in the browser, and its messages differ between browsers).
 *
 * The check covers what makes XML not well-formed in practice: tags that are
 * not closed or closed in the wrong order, more than one root element, text
 * or markup outside the root, malformed attributes, a bare `&` or `<`,
 * unterminated comments, CDATA sections and processing instructions. It is
 * deliberately lenient where a full parser needs a DTD: with a DOCTYPE,
 * entity names are not checked. Schema validation (`schema` on the property
 * type) is not part of it.
 *
 * Decisions: Storybook page "Properties/Introduction", section XML.
 */

/** Kind of a token; `text` is everything without its own color. */
export type XmlTokenType =
  | "text"
  | "punctuation"
  | "tagName"
  | "attributeName"
  | "attributeValue"
  | "entity"
  | "comment"
  | "cdata"
  | "processingInstruction"
  | "doctype";

export interface XmlToken {
  type: XmlTokenType;
  text: string;
}

export interface XmlSyntaxError {
  message: string;
  /** 1-based line and column of the error. */
  line: number;
  column: number;
}

export interface XmlScanResult {
  /** Tokens whose texts joined give back the input exactly. */
  tokens: XmlToken[];
  /** The first well-formedness error, or `null`. */
  error: XmlSyntaxError | null;
}

const NAME = /[A-Za-z_:\u00C0-\uFFFF][\w.\-:\u00B7\u00C0-\uFFFF]*/y;
const WHITESPACE = /[ \t\r\n]+/y;
const ENTITY = /&(?:#[0-9]+|#x[0-9A-Fa-f]+|[A-Za-z_:][\w.\-:]*);/y;
const PREDEFINED_ENTITIES = new Set(["amp", "lt", "gt", "quot", "apos"]);

function matchAt(pattern: RegExp, text: string, index: number) {
  pattern.lastIndex = index;
  return pattern.exec(text)?.[0];
}

function position(text: string, index: number) {
  const before = text.slice(0, index);
  const line = before.split("\n").length;
  return { line, column: index - before.lastIndexOf("\n") };
}

/** Splits XML into highlight tokens and checks that it is well-formed. */
export function scanXml(text: string): XmlScanResult {
  const tokens: XmlToken[] = [];
  let error: XmlSyntaxError | null = null;
  const openTags: { name: string; at: number }[] = [];
  let rootClosed = false;
  let hasRoot = false;
  let hasDoctype = false;
  let i = 0;

  function push(type: XmlTokenType, end: number) {
    if (end <= i) return;
    const last = tokens[tokens.length - 1];
    const piece = text.slice(i, end);
    if (last && last.type === type) last.text += piece;
    else tokens.push({ type, text: piece });
    i = end;
  }

  function fail(message: string, at = i) {
    if (!error) error = { message, ...position(text, at) };
  }

  const inRoot = () => openTags.length > 0;
  const outsideRoot = () => !inRoot();

  /** Checks `&…;` references in text or an attribute value. */
  function checkEntities(from: number, to: number) {
    for (let at = text.indexOf("&", from); at !== -1 && at < to; ) {
      const reference = matchAt(ENTITY, text, at);
      if (!reference || at + reference.length > to) {
        fail("'&' must be written as &amp;", at);
        return;
      }
      const name = reference.slice(1, -1);
      if (
        !name.startsWith("#") &&
        !PREDEFINED_ENTITIES.has(name) &&
        !hasDoctype
      ) {
        fail(`Unknown entity ${reference}`, at);
        return;
      }
      at = text.indexOf("&", at + reference.length);
    }
  }

  /** Text up to the next `<`, with its entity references. */
  function scanText() {
    const next = text.indexOf("<", i);
    const end = next === -1 ? text.length : next;
    const content = text.slice(i, end);
    if (outsideRoot() && content.trim() !== "") {
      fail(
        hasRoot
          ? "Text after the root element"
          : "Text before the root element",
        i + content.search(/\S/),
      );
    }
    const cdataEnd = content.indexOf("]]>");
    if (cdataEnd !== -1) fail("']]>' is not allowed in text", i + cdataEnd);
    checkEntities(i, end);
    while (i < end) {
      const amp = text.indexOf("&", i);
      const reference = amp !== -1 && amp < end && matchAt(ENTITY, text, amp);
      if (!reference) {
        push("text", end);
        break;
      }
      push("text", amp);
      push("entity", amp + reference.length);
    }
  }

  /** A construct from `open` to `close`, e.g. a comment. */
  function scanDelimited(type: XmlTokenType, close: string, name: string) {
    const end = text.indexOf(close, i + 2);
    if (end === -1) {
      fail(`${name} is not closed`);
      push(type, text.length);
      return false;
    }
    push(type, end + close.length);
    return true;
  }

  function scanComment() {
    const start = i;
    if (!scanDelimited("comment", "-->", "Comment")) return;
    const inner = text.slice(start + 4, i - 3);
    const doubleDash = inner.indexOf("--");
    if (doubleDash !== -1 || inner.endsWith("-")) {
      fail(
        "'--' is not allowed inside a comment",
        start + 4 + (doubleDash === -1 ? inner.length - 1 : doubleDash),
      );
    }
  }

  function scanProcessingInstruction() {
    const start = i;
    const target = matchAt(NAME, text, i + 2);
    if (!target) fail("Processing instruction needs a name", i + 2);
    if (target?.toLowerCase() === "xml") {
      const atStart = start === 0 || (start === 1 && text[0] === "\uFEFF");
      if (!atStart) {
        fail("The XML declaration must be at the very start", start);
      }
    }
    scanDelimited("processingInstruction", "?>", "Processing instruction");
  }

  function scanDoctype() {
    if (hasRoot || hasDoctype)
      fail("DOCTYPE must come before the root element");
    hasDoctype = true;
    let depth = 0;
    let quote: string | null = null;
    for (let at = i + 2; at < text.length; at++) {
      const char = text[at];
      if (quote) {
        if (char === quote) quote = null;
      } else if (char === '"' || char === "'") quote = char;
      else if (char === "[") depth++;
      else if (char === "]") depth--;
      else if (char === ">" && depth <= 0) {
        push("doctype", at + 1);
        return;
      }
    }
    fail("DOCTYPE is not closed");
    push("doctype", text.length);
  }

  function scanCdata() {
    if (outsideRoot()) fail("CDATA section outside the root element");
    scanDelimited("cdata", "]]>", "CDATA section");
  }

  function scanClosingTag() {
    const start = i;
    push("punctuation", i + 2);
    const name = matchAt(NAME, text, i);
    if (!name) {
      fail("Closing tag needs a name");
      return;
    }
    push("tagName", i + name.length);
    push("text", i + (matchAt(WHITESPACE, text, i)?.length ?? 0));
    if (text[i] === ">") push("punctuation", i + 1);
    else fail(`Expected '>' to close </${name}>`);

    const expected = openTags[openTags.length - 1]?.name;
    if (expected === undefined) {
      fail(`Closing tag </${name}> has no opening tag`, start);
    } else if (expected !== name) {
      fail(`Expected </${expected}>, found </${name}>`, start);
    } else {
      openTags.pop();
      if (openTags.length === 0) rootClosed = true;
    }
  }

  function scanAttributeValue() {
    const quote = text[i];
    if (quote !== '"' && quote !== "'") {
      fail("Attribute value must be in quotes");
      return false;
    }
    const end = text.indexOf(quote, i + 1);
    if (end === -1) {
      fail("Attribute value is not closed");
      push("attributeValue", text.length);
      return false;
    }
    const lessThan = text.indexOf("<", i);
    if (lessThan !== -1 && lessThan < end) {
      fail("'<' must be written as &lt; in an attribute value", lessThan);
    }
    checkEntities(i + 1, end);
    push("attributeValue", end + 1);
    return true;
  }

  function scanOpeningTag() {
    const start = i;
    const name = matchAt(NAME, text, i + 1);
    if (!name) {
      fail("'<' must be written as &lt; or start a tag name");
      push("text", i + 1);
      return;
    }
    if (rootClosed) fail("Only one root element is allowed", start);
    push("punctuation", i + 1);
    push("tagName", i + name.length);

    const attributes = new Set<string>();
    for (;;) {
      const space = matchAt(WHITESPACE, text, i);
      push("text", i + (space?.length ?? 0));
      if (i >= text.length) {
        fail(`Tag <${name}> is not closed`, start);
        return;
      }
      if (text.startsWith("/>", i)) {
        push("punctuation", i + 2);
        hasRoot = true;
        if (openTags.length === 0) rootClosed = true;
        return;
      }
      if (text[i] === ">") {
        push("punctuation", i + 1);
        hasRoot = true;
        openTags.push({ name, at: start });
        return;
      }
      const attribute = matchAt(NAME, text, i);
      if (!attribute) {
        fail(`Unexpected '${text[i]}' in tag <${name}>`);
        // Skip to the end of the tag so the rest still highlights.
        const end = text.indexOf(">", i);
        push("text", end === -1 ? text.length : end);
        continue;
      }
      if (!space) fail("Attributes must be separated by a space");
      if (attributes.has(attribute)) {
        fail(`Attribute '${attribute}' appears twice`);
      }
      attributes.add(attribute);
      push("attributeName", i + attribute.length);
      push("text", i + (matchAt(WHITESPACE, text, i)?.length ?? 0));
      if (text[i] !== "=") {
        fail(`Attribute '${attribute}' needs a value`);
        continue;
      }
      push("punctuation", i + 1);
      push("text", i + (matchAt(WHITESPACE, text, i)?.length ?? 0));
      if (!scanAttributeValue()) {
        if (i < text.length && text[i] !== ">" && text[i] !== "/") {
          push("text", i + 1);
        }
      }
    }
  }

  if (text.startsWith("\uFEFF")) push("text", 1);
  while (i < text.length) {
    if (text[i] !== "<") scanText();
    else if (text.startsWith("<!--", i)) scanComment();
    else if (text.startsWith("<![CDATA[", i)) scanCdata();
    else if (text.startsWith("<!DOCTYPE", i)) scanDoctype();
    else if (text.startsWith("<?", i)) scanProcessingInstruction();
    else if (text.startsWith("</", i)) scanClosingTag();
    else scanOpeningTag();
  }

  const unclosed = openTags[openTags.length - 1];
  if (unclosed) {
    fail(`Element <${unclosed.name}> is not closed`, unclosed.at);
  } else if (!hasRoot) {
    fail("XML needs a root element");
  }

  return { tokens, error };
}

/** The first well-formedness error as one line of text, or `null`. */
export function xmlSyntaxErrorMessage(text: string): string | null {
  const { error } = scanXml(text);
  if (!error) return null;
  return `Not well-formed XML: ${error.message} (line ${error.line}, column ${error.column})`;
}
