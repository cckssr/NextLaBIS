/**
 * Tells what the editor would drop from a stored text. The official UI edits
 * the same data, and imports write any HTML they like, so nothing may
 * disappear without the user knowing. Needs a DOM.
 */
import { toCleanHtml } from "./safeHtml";

/** Same meaning, different element. */
const TAG_MEANING: Record<string, string> = {
  B: "bold",
  STRONG: "bold",
  I: "italic",
  EM: "italic",
  U: "underline",
  INS: "underline",
  S: "strike",
  STRIKE: "strike",
  DEL: "strike",
};

/** Elements that only divide the text; losing one changes nothing. */
const STRUCTURE = new Set([
  ...["P", "DIV", "SPAN", "LI", "TR", "TBODY", "THEAD", "TFOOT"],
  ...["TABLE", "FIGURE", "COLGROUP", "COL"],
]);

const BLOCKS =
  /^(?:P|DIV|H[1-6]|UL|OL|LI|BLOCKQUOTE|FIGURE|FIGCAPTION|TABLE|CAPTION|TR|TD|TH|PRE|DL|DT|DD|HR)$/;

/** Shown to the user; other formatting is called "some formatting". */
const NAMES: Record<string, string> = {
  code: "code",
  pre: "code",
  figcaption: "table captions",
  caption: "table captions",
  dl: "definition lists",
  dt: "definition lists",
  dd: "definition lists",
  small: "small text",
  "margin-left": "indentation",
  "list-style-type": "list markers",
};

const OTHER_FORMATTING = "some formatting";
const EMBEDDED_CONTENT = "embedded content";

/** Content that the cleaning removes, but that a reader would miss. */
const EMBEDDED =
  "iframe, video, audio, object, embed, svg, math, canvas, form, input, select, textarea, button";

type Formatting = ReadonlyMap<string, string>;

function styleFormatting(element: HTMLElement, into: Map<string, string>) {
  for (const name of element.style) {
    const value = element.style.getPropertyValue(name);
    if (name === "font-weight") {
      const bold = value === "bold" || Number(value) >= 600;
      if (bold) into.set("bold", "");
    } else if (name === "font-style") {
      if (value === "italic") into.set("italic", "");
    } else if (name.startsWith("text-decoration")) {
      if (value.includes("underline")) into.set("underline", "");
      if (value.includes("line-through")) into.set("strike", "");
    } else if (
      name === "text-align" &&
      (value === "left" || value === "start")
    ) {
      into.delete(name);
    } else {
      into.set(name, value);
    }
  }
}

/** Formatting of the text in `element`, given that around it. */
function formattingOf(element: HTMLElement, outer: Formatting): Formatting {
  const own = new Map(outer);
  const { tagName } = element;
  const tag = tagName.toLowerCase();
  if (tagName in TAG_MEANING) own.set(TAG_MEANING[tagName], "");
  else if (tagName === "A") {
    if (element.hasAttribute("href")) {
      own.set("link", element.getAttribute("href") ?? "");
    }
  } else if (tagName === "UL" || tagName === "OL") {
    const start = element.getAttribute("start") ?? "1";
    const type = element.getAttribute("type") ?? "";
    own.set("list", `${outer.get("list") ?? ""}>${tag}${start}${type}`);
  } else if (tagName === "TD" || tagName === "TH") {
    const spans = ["colspan", "rowspan"].map(
      (name) => element.getAttribute(name) ?? "1",
    );
    own.set("cell", `${tag} ${spans.join(" ")}`);
  } else if (!STRUCTURE.has(tagName)) own.set(tag, "");
  const className = element.getAttribute("class");
  if (className && className !== "table") {
    own.set("class", `${outer.get("class") ?? ""} ${className}`);
  }
  styleFormatting(element, own);
  return own;
}

interface Piece {
  /** Formatting as one text, so that pieces can be compared. */
  key: string;
  text: string;
  formatting: Formatting;
}

const NO_FORMATTING: Formatting = new Map();
const BREAK = "¶";

/** The content in reading order: runs of text with their formatting. */
function readPieces(html: string): Piece[] {
  const { body } = new DOMParser().parseFromString(html, "text/html");
  const pieces: Piece[] = [];

  function add(text: string, formatting: Formatting) {
    const key = JSON.stringify([...formatting].sort());
    const last = pieces.at(-1);
    if (last && last.key === key && text !== BREAK && last.text !== BREAK) {
      last.text += text;
    } else if (text !== BREAK || last?.text !== BREAK) {
      pieces.push({ key, text, formatting });
    }
  }
  const addBreak = () => add(BREAK, NO_FORMATTING);

  function read(node: Node, formatting: Formatting) {
    if (node.nodeType === Node.TEXT_NODE) {
      add(node.textContent ?? "", formatting);
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    const element = node as HTMLElement;
    const { tagName } = element;
    // Kept as a whole, so compared as a whole.
    if (tagName === "IMG" || element.matches("figure.image, figure.media")) {
      const isBlock = tagName !== "IMG";
      if (isBlock) addBreak();
      add(`[${element.outerHTML}]`, NO_FORMATTING);
      if (isBlock) addBreak();
      return;
    }
    if (tagName === "BR") {
      // In a list item, lines and paragraphs are the same (`toStoredHtml`).
      if (formatting.has("list") && !formatting.has("cell")) addBreak();
      else add("⏎", NO_FORMATTING);
      return;
    }
    const inner = formattingOf(element, formatting);
    const isBlock = BLOCKS.test(tagName);
    if (isBlock) addBreak();
    // Also notice an empty cell and a line.
    if (["TD", "TH", "HR"].includes(tagName)) {
      add(`[${tagName}]`, NO_FORMATTING);
      addBreak();
    }
    element.childNodes.forEach((child) => read(child, inner));
    if (isBlock) addBreak();
  }
  body.childNodes.forEach((child) => read(child, NO_FORMATTING));

  return pieces.map((piece) => ({
    ...piece,
    text: piece.text.replace(/[\s\u00a0]+/g, " "),
  }));
}

/** Pieces as text to compare; spaces at the edges of a block do not count. */
function toComparable(pieces: readonly Piece[]): string {
  const isBreak = (piece?: Piece) => !piece || piece.text === BREAK;
  const lines: string[] = [];
  pieces.forEach(({ key, text }, index) => {
    if (text === BREAK) {
      if (lines.length > 0 && lines.at(-1) !== BREAK) lines.push(BREAK);
      return;
    }
    let shown = text;
    if (isBreak(pieces[index - 1])) shown = shown.trimStart();
    if (isBreak(pieces[index + 1])) shown = shown.trimEnd();
    if (shown !== "") lines.push(key + shown);
  });
  if (lines.at(-1) === BREAK) lines.pop();
  return lines.join("\n");
}

/** Formatting used anywhere in the text, with its value. */
function usedFormatting(pieces: readonly Piece[]): Set<string> {
  return new Set(
    pieces.flatMap(({ formatting }) =>
      [...formatting].map(([name, value]) => `${name}\n${value}`),
    ),
  );
}

/**
 * Names what is in the stored text but not in what the editor makes of it,
 * e.g. `["code"]`. Empty when nothing gets lost.
 *
 * @param stored - The text as openBIS has it.
 * @param edited - What would be written after an edit (`toStoredHtml`).
 */
export function findLostFormatting(
  stored: string,
  edited: string | null,
): string[] {
  const lost = new Set<string>();
  const page = new DOMParser().parseFromString(stored, "text/html");
  if (page.querySelector(EMBEDDED)) lost.add(EMBEDDED_CONTENT);

  const before = readPieces(toCleanHtml(stored));
  const after = readPieces(edited ?? "");
  if (toComparable(before) !== toComparable(after)) {
    const kept = usedFormatting(after);
    const names = [...usedFormatting(before)]
      .filter((entry) => !kept.has(entry))
      .map((entry) => NAMES[entry.split("\n")[0]] ?? OTHER_FORMATTING);
    names.forEach((name) => lost.add(name));
    if (lost.size === 0) lost.add(OTHER_FORMATTING);
  }
  return [...lost];
}
