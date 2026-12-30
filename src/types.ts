export type RelationshipLists = {
  followers: string[];
  following: string[];
};

export type AccountSnapshot = RelationshipLists & {
  id: string;
  importedAt: string;
  sourceFileName: string;
};

export type ImportResult = RelationshipLists & {
  importedFiles: string[];
  ignoredFiles: string[];
  skippedEntries: number;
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
