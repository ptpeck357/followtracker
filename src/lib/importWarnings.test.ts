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

  describe("with follow dates", () => {
    const following2014 = Date.UTC(2014, 10, 21) / 1000;
    const followers2015 = Date.UTC(2015, 2, 1) / 1000;
    const followers2026 = Date.UTC(2026, 11, 2) / 1000;

    function datedImport(followerDates: number[], followerCount = followerDates.length): ImportResult {
      return importResult({
        followers: names(followerCount),
        followDates: {
          followers: followerDates.map((followedAt, index) => [`user${index}`, followedAt]),
          following: [["user0", following2014], ["user1", followers2026]]
        }
      });
    }

    it("flags followers that are all much newer than the oldest follow", () => {
      expect(getImportWarnings(datedImport([followers2026, followers2026 + 1]))).toEqual([expect.stringContaining("All time")]);
    });

    it("stays quiet when any follower is old", () => {
      expect(getImportWarnings(datedImport([followers2026, followers2015]))).toEqual([]);
    });

    it("stays quiet when some followers have no date", () => {
      expect(getImportWarnings(datedImport([followers2026], 2))).toEqual([]);
    });
  });
});
