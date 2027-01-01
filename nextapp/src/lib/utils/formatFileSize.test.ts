import { describe, expect, it } from "vitest";

import { formatFileSize } from "./formatFileSize";

describe("formatFileSize", () => {
  it("uses the largest unit below 1000", () => {
    expect(formatFileSize(0, "en-US")).toBe("0 bytes");
    expect(formatFileSize(999, "en-US")).toBe("999 bytes");
    expect(formatFileSize(48_213, "en-US")).toBe("48.2 kB");
    expect(formatFileSize(1_048_576, "en-US")).toBe("1 MB");
    expect(formatFileSize(5.5e15, "en-US")).toBe("5,500 TB");
  });

  it("does not round up to 1,000 of a unit", () => {
    expect(formatFileSize(999_960, "en-US")).toBe("1 MB");
  });

  it("follows the display locale", () => {
    expect(formatFileSize(48_213, "de-DE")).toBe("48,2 kB");
  });
});
