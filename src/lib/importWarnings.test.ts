import { describe, expect, it } from "vitest";
import type { ImportResult } from "../types";
import { getImportWarnings } from "./importWarnings";

function names(count: number, prefix = "user"): string[] {
  return Array.from({ length: count }, (_, index) => `${prefix}${index}`);
}

function importResult(overrides: Partial<ImportResult> = {}): ImportResult {
  return {
    followers: names(100),
    following: names(50),
    importedFiles: ["followers_1.json", "following.json"],
    ignoredFiles: [],
    skippedEntries: 0,
    followDates: { followers: [], following: [] },
    ...overrides
  };
}

describe("getImportWarnings", () => {
  it("stays quiet for a complete first import", () => {
    expect(getImportWarnings(importResult())).toEqual([]);
  });

  it("names missing split follower files", () => {
    const [warning] = getImportWarnings(importResult({ importedFiles: ["followers_1.json", "followers_3.json"] }));
    expect(warning).toContain("followers_2.json");
  });

  it("flags a large drop but not ordinary change", () => {
    const previous = { followers: names(100), following: names(50) };
    expect(getImportWarnings(importResult({ followers: names(95) }), previous)).toEqual([]);
    expect(getImportWarnings(importResult({ followers: names(60) }), previous)).toEqual([
      expect.stringContaining("fell from 100 to 60")
    ]);
  });

  it("does not flag a few unfollows on a small account", () => {
    const previous = { followers: names(10), following: names(50) };
    expect(getImportWarnings(importResult({ followers: names(5) }), previous)).toEqual([]);
  });

  it("flags a repeated import but not one of equal size", () => {
    const previous = { followers: names(100), following: names(50) };
    expect(getImportWarnings(importResult(), previous)).toEqual([expect.stringContaining("identical")]);
    expect(getImportWarnings(importResult({ followers: names(100, "other") }), previous)).toEqual([]);
  });

  it("flags empty lists and skipped entries", () => {
    const warnings = getImportWarnings(importResult({ followers: [], skippedEntries: 1 }));
    expect(warnings).toEqual(["The followers list is empty.", expect.stringContaining("1 entry had")]);
  });
});
