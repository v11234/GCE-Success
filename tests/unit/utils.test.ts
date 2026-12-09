import { describe, expect, it } from "vitest";
import { formatXaf, normalizeCameroonPhone } from "@/lib/utils";

describe("normalizeCameroonPhone", () => {
  it("normalizes 9-digit local Cameroon mobile numbers", () => {
    expect(normalizeCameroonPhone("677123456")).toBe("237677123456");
    expect(normalizeCameroonPhone("699 12 34 56")).toBe("237699123456");
  });

  it("normalizes international +237 numbers", () => {
    expect(normalizeCameroonPhone("+237 677-12-34-56")).toBe("237677123456");
    expect(normalizeCameroonPhone("237655001122")).toBe("237655001122");
  });

  it("rejects invalid phone numbers", () => {
    expect(normalizeCameroonPhone("12345")).toBeNull();
    expect(normalizeCameroonPhone("237512345678")).toBeNull();
    expect(normalizeCameroonPhone("+33612345678")).toBeNull();
  });
});

describe("formatXaf", () => {
  it("formats XAF amounts without decimals", () => {
    const formatted = formatXaf(2500);
    expect(formatted).toMatch(/2[,\s\u00a0]500/);
  });
});
