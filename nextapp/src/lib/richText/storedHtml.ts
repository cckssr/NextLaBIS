/**
 * Between the HTML of the editor and the HTML that openBIS stores. Needs a
 * DOM, so it runs in the browser only.
 */
import { toStoredAddress } from "./objectLink";
import { toCleanHtml } from "./safeHtml";

const parseBody = (html: string) =>
  new DOMParser().parseFromString(html, "text/html").body;

/**
 * The stored text as the editor reads it: cleaned, and with the alignment of a
 * list item at a paragraph, because the editor aligns only paragraphs.
 */
export function toEditorHtml(stored: string): string {
  const body = parseBody(toCleanHtml(stored));
  for (const item of body.querySelectorAll<HTMLElement>("li[style]")) {
    const { textAlign } = item.style;
    if (textAlign === "" || item.querySelector(":scope > p")) continue;
    const paragraph = document.createElement("p");
    paragraph.style.textAlign = textAlign;
    const firstBlock = item.querySelector(":scope > ul, :scope > ol");
    while (item.firstChild && item.firstChild !== firstBlock) {
      paragraph.append(item.firstChild);
    }
    item.prepend(paragraph);
  }
  return body.innerHTML;
}

/**
 * A list item holds its text directly, and its lines are separated by `<br>`:
 * the ELN turns an item with several paragraphs into text without a list.
 */
function unwrapListItems(body: HTMLElement) {
  for (const item of body.querySelectorAll("li")) {
    const [first] = item.children;
    if (first?.tagName !== "P") continue;
    const style = first.getAttribute("style");
    if (style) item.setAttribute("style", style);
    // The paragraphs before a nested list.
    const blocks = [...item.children];
    const end = blocks.findIndex(({ tagName }) => tagName !== "P");
    const lines = end === -1 ? blocks : blocks.slice(0, end);
    lines.forEach((line, index) => {
      if (index > 0) line.before(document.createElement("br"));
      line.replaceWith(...line.childNodes);
    });
  }
}

/** A cell with a single paragraph holds its text directly. */
function unwrapCells(body: HTMLElement) {
  for (const cell of body.querySelectorAll("td, th")) {
    const [only, ...others] = cell.children;
    if (only?.tagName !== "P" || others.length > 0) continue;
    if (only.attributes.length === 0) only.replaceWith(...only.childNodes);
  }
}

/** Header rows belong into `<thead>`; the ELN reads them from there. */
function addTableHeads(body: HTMLElement) {
  for (const table of body.querySelectorAll("table")) {
    const [section] = table.tBodies;
    if (!section) continue;
    const rows = [...section.rows];
    const isHead = (row: HTMLTableRowElement) =>
      row.cells.length > 0 && [...row.cells].every((c) => c.tagName === "TH");
    const firstBodyRow = rows.findIndex((row) => !isHead(row));
    const count = firstBodyRow === -1 ? rows.length : firstBodyRow;
    if (count === 0) continue;
    table.createTHead().append(...rows.slice(0, count));
    if (section.rows.length === 0) section.remove();
  }
}

/** Browsers show several spaces in a row only as `&nbsp;`. */
function keepSpaces(body: HTMLElement) {
  const walker = document.createTreeWalker(body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const text = walker.currentNode as Text;
    text.data = text.data.replace(/ {2,}/g, (spaces) =>
      " \u00a0".repeat(spaces.length).slice(0, spaces.length),
    );
  }
}

const EMPTY_BLOCK = "p, h1, h2, h3, h4, h5, h6, li, td, th";

/** Blocks without content collapse when shown, so the ELN fills them. */
function fillEmptyBlocks(body: HTMLElement) {
  for (const block of body.querySelectorAll(EMPTY_BLOCK)) {
    if (!block.hasChildNodes()) block.textContent = "\u00a0";
  }
}

const isEmptyParagraph = (element: Element | null) =>
  element?.tagName === "P" && !element.hasChildNodes();

const CONTENT = "img, oembed, table, hr";

/**
 * The HTML of the editor as the ELN writes it, or `null` for an empty text.
 * Empty paragraphs at the end are left out: the editor adds one after a table
 * or an image, so that the user can go on writing.
 */
export function toStoredHtml(editorHtml: string): string | null {
  const body = parseBody(editorHtml);
  while (isEmptyParagraph(body.lastElementChild))
    body.lastElementChild?.remove();
  const hasText = (body.textContent ?? "").trim() !== "";
  if (!hasText && !body.querySelector(CONTENT)) return null;
  unwrapListItems(body);
  unwrapCells(body);
  addTableHeads(body);
  keepSpaces(body);
  fillEmptyBlocks(body);
  return body.innerHTML.normalize("NFC");
}

/** Address of a file that the ELN has uploaded to openBIS. */
const ELN_FILE = /^\/openbis\/openbis\/file-service\//;

/** Styles that carry meaning; colours and fonts of another page do not. */
const PASTED_STYLES = [
  "font-weight",
  "font-style",
  "text-align",
  "text-decoration",
  "text-decoration-line",
  "vertical-align",
];

/**
 * Prepares pasted HTML. Text from other programs takes on the look of the
 * text around it, and images are left out, because openBIS would store
 * neither their data nor a lasting address. `droppedImages` tells how many.
 */
export function preparePastedHtml(html: string): {
  html: string;
  droppedImages: number;
} {
  const page = new DOMParser().parseFromString(html, "text/html");
  const { body } = page;
  let droppedImages = 0;
  for (const image of body.querySelectorAll("img")) {
    if (ELN_FILE.test(image.getAttribute("src") ?? "")) continue;
    droppedImages++;
    (image.closest("figure") ?? image).remove();
  }
  // Copied from a text or a list of this app.
  for (const link of body.querySelectorAll("a[href]")) {
    const href = link.getAttribute("href") ?? "";
    link.setAttribute("href", toStoredAddress(href, location.origin));
  }
  // Copied from this editor or another one of its kind.
  if (body.querySelector("[data-pm-slice]")) {
    return { html: body.innerHTML, droppedImages };
  }
  for (const element of body.querySelectorAll<HTMLElement>("[style]")) {
    // Google Docs wraps everything into a `<b>` that is not bold.
    if (element.tagName === "B" && element.style.fontWeight === "normal") {
      element.replaceWith(...element.childNodes);
      continue;
    }
    const styles = PASTED_STYLES.map((name) => [
      name,
      element.style.getPropertyValue(name),
    ]).filter(([, value]) => value !== "");
    element.removeAttribute("style");
    for (const [name, value] of styles) element.style.setProperty(name, value);
  }
  return { html: body.innerHTML, droppedImages };
}
