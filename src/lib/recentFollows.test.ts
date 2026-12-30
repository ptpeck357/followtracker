import { describe, expect, it } from "vitest";
import type { AccountSnapshot, FollowDates } from "../types";
import { compareRelationships } from "./comparison";
import { getRecentLists, selectRecentFollows } from "./recentFollows";

const importedAt = "2026-12-30T12:00:00.000Z";

function daysBeforeImport(days: number): number {
  return Date.parse(importedAt) / 1000 - days * 24 * 60 * 60;
}

describe("selectRecentFollows", () => {
  const lists = { followers: ["ana", "ben"], following: ["cat"] };

  it("keeps follows up to and including 30 days before the import", () => {
    const dates: FollowDates = {
      followers: [["ana", daysBeforeImport(30)], ["ben", daysBeforeImport(31)]],
      following: [["cat", daysBeforeImport(400)]]
    };
    expect(selectRecentFollows(lists, dates, importedAt)).toEqual({ followers: [["ana", daysBeforeImport(30)]], following: [] });
  });

  it("reports unknown when a list has no dates", () => {
    const dates: FollowDates = { followers: [["ana", daysBeforeImport(1)]], following: [] };
    expect(selectRecentFollows(lists, dates, importedAt)).toBeUndefined();
  });

  it("accepts an account that follows nobody", () => {
    const dates: FollowDates = { followers: [["ana", daysBeforeImport(1)]], following: [] };
    expect(selectRecentFollows({ ...lists, following: [] }, dates, importedAt)).toEqual(dates);
  });
});

describe("getRecentLists", () => {
  const snapshot: AccountSnapshot = {
    id: "1",
    importedAt,
    followers: ["ana", "ben", "cat", "constructor", "eve"],
    following: ["ben", "cat", "dan", "eve", "fay"],
    sourceFileName: "",
    recentFollows: {
      followers: [["ana", daysBeforeImport(9)], ["ben", daysBeforeImport(2)], ["cat", daysBeforeImport(5)]],
      following: [["cat", daysBeforeImport(1)], ["dan", daysBeforeImport(3)]]
    }
  };

  it("filters each list by the follow that matters to it, newest first", () => {
    expect(getRecentLists(snapshot, compareRelationships(snapshot))).toEqual({
      "not-following-back": [["dan", daysBeforeImport(3)]],
      "not-followed-back": [["ana", daysBeforeImport(9)]],
      "new-followers": [["ben", daysBeforeImport(2)], ["cat", daysBeforeImport(5)], ["ana", daysBeforeImport(9)]],
      mutuals: [["cat", daysBeforeImport(1)], ["ben", daysBeforeImport(2)]]
    });
  });

  it("returns null for snapshots without follow dates", () => {
    const undated = { ...snapshot, recentFollows: undefined };
    expect(getRecentLists(undated, compareRelationships(undated))).toBeNull();
  });
});
