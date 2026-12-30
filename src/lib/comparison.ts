import type { AccountSnapshot, FollowerChanges, RelationshipComparison, RelationshipLists } from "../types";

function difference(source: string[], excluded: string[]): string[] {
  const excludedNames = new Set(excluded);
  return source.filter((name) => !excludedNames.has(name));
}

function intersection(source: string[], other: string[]): string[] {
  const otherNames = new Set(other);
  return source.filter((name) => otherNames.has(name));
}

export function compareRelationships({ followers, following }: RelationshipLists): RelationshipComparison {
  return {
    notFollowingBack: difference(following, followers),
    notFollowedBack: difference(followers, following),
    mutuals: intersection(following, followers)
  };
}

export function compareFollowers(baseline: RelationshipLists, current: RelationshipLists): FollowerChanges {
  return {
    unfollowed: difference(baseline.followers, current.followers),
    newFollowers: difference(current.followers, baseline.followers)
  };
}

export type HistoryEntry = {
  snapshot: AccountSnapshot;
  /** Null for the oldest snapshot, which has nothing to be compared with. */
  changes: FollowerChanges | null;
};

/** Expects snapshots ordered newest first. */
export function buildHistory(snapshots: AccountSnapshot[]): HistoryEntry[] {
  return snapshots.map((snapshot, index) => {
    const older = snapshots[index + 1];
    return { snapshot, changes: older ? compareFollowers(older, snapshot) : null };
  });
}
