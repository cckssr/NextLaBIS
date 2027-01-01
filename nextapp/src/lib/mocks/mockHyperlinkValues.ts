import type { RawPropertyValues } from "@/lib/properties/model";

/** Valid but extreme HYPERLINK values: very long, no natural break points. */
export const hyperlinkEdgeCaseValues: RawPropertyValues = {
  "QUANTUM_DOT_SAMPLE.PROTOCOL_URL":
    "https://protocols.example.org/quantum-dots/cdse-zns/core-shell-synthesis/version-3/appendix-b/purification-by-repeated-precipitation-and-redispersion?revision=2026-03-01&section=washing-steps&highlight=ethanol-hexane-ratio",
};

/** Stored HYPERLINK values that do not parse; shown as text, never as links. */
export const hyperlinkInvalidValues: RawPropertyValues = {
  // free text instead of an address
  "QUANTUM_DOT_SAMPLE.PROTOCOL_URL": "see wiki page",
};

/** A scheme that would run code if rendered as a link. */
export const hyperlinkUnsafeValues: RawPropertyValues = {
  "QUANTUM_DOT_SAMPLE.PROTOCOL_URL": "javascript:alert(document.cookie)",
};

/** A stored value that is not text at all. */
export const hyperlinkNativeValues: RawPropertyValues = {
  "QUANTUM_DOT_SAMPLE.PROTOCOL_URL": 42,
};
