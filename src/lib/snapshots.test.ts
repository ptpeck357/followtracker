import { describe, expect, it } from "vitest";
import type { ImportResult } from "../types";
import { addSnapshot, createSnapshot, MAX_SNAPSHOTS, removeSnapshot } from "./snapshots";

const result: ImportResult = {
  followers: ["ana"],
  following: ["ben"],
  importedFiles: ["followers_1.json", "following.json"],
  ignoredFiles: ["posts.json"],
  skippedEntries: 0,
  followDates: { followers: [], following: [] }
};

describe("snapshots", () => {
  it("creates a snapshot from an import", () => {
    expect(createSnapshot(result)).toMatchObject({
      followers: ["ana"],
      following: ["ben"],
      sourceFileName: "followers_1.json, following.json"
    });
  });

  it("puts the newest first and drops the oldest past the limit", () => {
    const full = Array.from({ length: MAX_SNAPSHOTS }, () => createSnapshot(result));
    const newest = createSnapshot(result);
    const next = addSnapshot(full, newest);
    expect(next).toHaveLength(MAX_SNAPSHOTS);
    expect(next[0]).toBe(newest);
    expect(next).not.toContain(full[MAX_SNAPSHOTS - 1]);
  });

  it("removes only the requested snapshot", () => {
    const first = createSnapshot(result);
    const second = createSnapshot(result);
    expect(removeSnapshot([first, second], first.id)).toEqual([second]);
  });
});
