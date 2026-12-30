import type { AccountSnapshot, DatedName, FollowDates, RecentTab, RelationshipComparison } from "../types";

export const RECENT_DAYS = 30;
const DAY_IN_MS = 24 * 60 * 60 * 1000;

/** The window ends at the import, because that is the latest moment the snapshot describes. */
export function getRecentWindow(importedAt: string): { start: Date; end: Date } {
  const end = new Date(importedAt);
  return { start: new Date(end.getTime() - RECENT_DAYS * DAY_IN_MS), end };
}

/**
 * Keeps only recent dates, so snapshots stay small enough for local storage.
 * Returns undefined when a list has no dates, since an empty result would look like "nobody followed".
 */
export function selectRecentFollows(
  lists: { followers: string[]; following: string[] },
  dates: FollowDates,
  importedAt: string
): FollowDates | undefined {
  const isMissingDates = (names: string[], dated: DatedName[]) => names.length > 0 && dated.length === 0;
  if (isMissingDates(lists.followers, dates.followers) || isMissingDates(lists.following, dates.following)) return undefined;

  const startInSeconds = getRecentWindow(importedAt).start.getTime() / 1000;
  const isRecent = ([, followedAt]: DatedName) => followedAt >= startInSeconds;
  return { followers: dates.followers.filter(isRecent), following: dates.following.filter(isRecent) };
}

function pickDated(usernames: string[], getDate: (name: string) => number | undefined): DatedName[] {
  return usernames
    .flatMap((name): DatedName[] => {
      const followedAt = getDate(name);
      return followedAt === undefined ? [] : [[name, followedAt]];
    })
    .sort((first, second) => second[1] - first[1]);
}

/** Lists recent follows, newest first. Null when the snapshot has no follow dates. */
export function getRecentLists(
  snapshot: AccountSnapshot,
  relationships: RelationshipComparison
): Record<RecentTab, DatedName[]> | null {
  if (!snapshot.recentFollows) return null;
  const followedYou = new Map(snapshot.recentFollows.followers);
  const youFollowed = new Map(snapshot.recentFollows.following);

  // Two people become mutual when the second follow happens.
  const becameMutual = (name: string) => {
    const dates = [followedYou.get(name), youFollowed.get(name)].filter((date) => date !== undefined);
    return dates.length ? Math.max(...dates) : undefined;
  };

  return {
    "not-following-back": pickDated(relationships.notFollowingBack, (name) => youFollowed.get(name)),
    "not-followed-back": pickDated(relationships.notFollowedBack, (name) => followedYou.get(name)),
    "new-followers": pickDated(snapshot.followers, (name) => followedYou.get(name)),
    mutuals: pickDated(relationships.mutuals, becameMutual)
  };
}
