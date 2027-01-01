/**
 * Boxes of the text lines in an element, top to bottom. For layout checks in
 * stories: `getBoundingClientRect` includes padding, these boxes do not.
 */
export function getTextLines(element: Element): DOMRect[] {
  const range = document.createRange();
  range.selectNodeContents(element);
  return [...range.getClientRects()].filter((rect) => rect.width > 0);
}

/** Vertical center of a box. */
export function getCenterY(rect: DOMRect): number {
  return rect.top + rect.height / 2;
}
