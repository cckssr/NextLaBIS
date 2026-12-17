import type { RawPropertyValues } from "../properties/model";

/** Valid but extreme HYPERLINK values: very long, no natural break points. */
export const hyperlinkEdgeCaseValues: RawPropertyValues = {
  PROTOCOL_URL:
    "https://protocols.example.org/quantum-dots/cdse-zns/core-shell-synthesis/version-3/appendix-b/purification-by-repeated-precipitation-and-redispersion?revision=2026-03-01&section=washing-steps&highlight=ethanol-hexane-ratio",
};

/** Stored HYPERLINK values that do not parse; shown as text, never as links. */
export const hyperlinkInvalidValues: RawPropertyValues = {
  // no scheme
  PROTOCOL_URL: "protocols.example.org/qd/cdse-zns-v3",
};

/** A scheme that would run code if rendered as a link. */
export const hyperlinkUnsafeValues: RawPropertyValues = {
  PROTOCOL_URL: "javascript:alert(document.cookie)",
};

/** A stored value that is not text at all. */
export const hyperlinkNativeValues: RawPropertyValues = {
  PROTOCOL_URL: 42,
};
