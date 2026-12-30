export type RelationshipLists = {
  followers: string[];
  following: string[];
};

/** A username and when the follow happened, in Unix seconds as Instagram exports it. */
export type DatedName = [username: string, followedAt: number];

export type FollowDates = {
  followers: DatedName[];
  following: DatedName[];
};

export type AccountSnapshot = RelationshipLists & {
  id: string;
  importedAt: string;
  sourceFileName: string;
  /** Missing on snapshots saved before dates were tracked, and on exports without dates. */
  recentFollows?: FollowDates;
};

export type ImportResult = RelationshipLists & {
  importedFiles: string[];
  ignoredFiles: string[];
  skippedEntries: number;
  followDates: FollowDates;
};

export type RelationshipComparison = {
  notFollowingBack: string[];
  notFollowedBack: string[];
  mutuals: string[];
};

export type FollowerChanges = {
  unfollowed: string[];
  newFollowers: string[];
};

export type Tab = "not-following-back" | "not-followed-back" | "unfollowed" | "new-followers" | "mutuals";

/** Exports don't record unfollows, so that list can't be filtered by date. */
export type RecentTab = Exclude<Tab, "unfollowed">;
