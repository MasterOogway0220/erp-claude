import { describe, expect, it } from "vitest";
import {
  DOCS_SESSION_MS,
  checkDocsPassword,
  docsKey,
  safeNext,
  signDocsToken,
  verifyDocsToken,
} from "./session";

const key = docsKey("correct horse", "nextauth")!;

describe("docsKey", () => {
  it("is null when no password is configured (fail closed)", () => {
    expect(docsKey(undefined, "x")).toBeNull();
    expect(docsKey("", "x")).toBeNull();
  });
  it("changes when the password changes", () => {
    expect(docsKey("a", "x")!.equals(docsKey("b", "x")!)).toBe(false);
  });
});

describe("signDocsToken / verifyDocsToken", () => {
  const now = 1_800_000_000_000;

  it("accepts a fresh token", () => {
    expect(verifyDocsToken(signDocsToken(key, now), key, now + 1000)).toBe(true);
  });
  it("rejects an expired token", () => {
    expect(verifyDocsToken(signDocsToken(key, now), key, now + DOCS_SESSION_MS + 1)).toBe(false);
  });
  it("rejects a token signed under another password", () => {
    const other = docsKey("other", "nextauth")!;
    expect(verifyDocsToken(signDocsToken(other, now), key, now)).toBe(false);
  });
  it("rejects a tampered expiry", () => {
    const [v, , sig] = signDocsToken(key, now).split(".");
    expect(verifyDocsToken(`${v}.${now + DOCS_SESSION_MS - 5}.${sig}`, key, now)).toBe(false);
  });
  it("rejects an expiry beyond one session length even with a valid MAC shape", () => {
    expect(verifyDocsToken(signDocsToken(key, now + 10 * DOCS_SESSION_MS), key, now)).toBe(false);
  });
  it("rejects garbage, missing token and missing key", () => {
    expect(verifyDocsToken("v1.abc.def", key, now)).toBe(false);
    expect(verifyDocsToken("", key, now)).toBe(false);
    expect(verifyDocsToken(undefined, key, now)).toBe(false);
    expect(verifyDocsToken(signDocsToken(key, now), null, now)).toBe(false);
  });
});

describe("checkDocsPassword", () => {
  it("matches only the exact password", () => {
    expect(checkDocsPassword("correct horse", "correct horse")).toBe(true);
    expect(checkDocsPassword("correct hors", "correct horse")).toBe(false);
    expect(checkDocsPassword("Correct horse", "correct horse")).toBe(false);
  });
  it("never matches when the password is unset", () => {
    expect(checkDocsPassword("", undefined)).toBe(false);
    expect(checkDocsPassword("anything", undefined)).toBe(false);
    expect(checkDocsPassword("", "")).toBe(false);
  });
  it("rejects non-strings and absurd lengths", () => {
    expect(checkDocsPassword(null, "x")).toBe(false);
    expect(checkDocsPassword("x".repeat(513), "x".repeat(513))).toBe(false);
  });
});

describe("safeNext", () => {
  it("keeps /document paths", () => {
    expect(safeNext("/document/modules/quotations")).toBe("/document/modules/quotations");
  });
  it("refuses anything else", () => {
    expect(safeNext("https://evil.test")).toBe("/document");
    expect(safeNext("//evil.test")).toBe("/document");
    expect(safeNext("/admin")).toBe("/document");
    expect(safeNext("/documentx")).toBe("/document");
    expect(safeNext(undefined)).toBe("/document");
  });
});
