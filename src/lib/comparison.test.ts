import { describe, expect, it } from "vitest";
import type { AccountSnapshot } from "../types";
import { buildHistory, compareFollowers, compareRelationships } from "./comparison";

function snapshot(id: string, followers: string[], following: string[] = []): AccountSnapshot {
  return { id, importedAt: "2026-01-01T00:00:00.000Z", followers, following, sourceFileName: "" };
}

describe("compareRelationships", () => {
  it("splits accounts into one-way and mutual groups", () => {
    const result = compareRelationships({ followers: ["ana", "ben", "cat"], following: ["ben", "cat", "dan"] });
    expect(result).toEqual({ notFollowingBack: ["dan"], notFollowedBack: ["ana"], mutuals: ["ben", "cat"] });
  });

  it("returns empty groups for empty lists", () => {
    expect(compareRelationships({ followers: [], following: [] })).toEqual({
      notFollowingBack: [],
      notFollowedBack: [],
      mutuals: []
    });
  });
});

describe("compareFollowers", () => {
  it("identifies lost and gained followers", () => {
    const result = compareFollowers(snapshot("old", ["ana", "ben"]), snapshot("new", ["ben", "cat"]));
    expect(result).toEqual({ unfollowed: ["ana"], newFollowers: ["cat"] });
  });

  it("ignores changes to who the user follows", () => {
    const result = compareFollowers(snapshot("old", ["ana"], ["ben"]), snapshot("new", ["ana"], ["cat"]));
    expect(result).toEqual({ unfollowed: [], newFollowers: [] });
  });
});

describe("buildHistory", () => {
  it("compares each snapshot with the next older one", () => {
    const history = buildHistory([snapshot("3", ["ana", "cat"]), snapshot("2", ["ana"]), snapshot("1", ["ana", "ben"])]);
    expect(history.map((entry) => entry.changes)).toEqual([
      { unfollowed: [], newFollowers: ["cat"] },
      { unfollowed: ["ben"], newFollowers: [] },
      null
    ]);
  });
});
