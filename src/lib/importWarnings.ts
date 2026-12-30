import type { DatedName, ImportResult, RelationshipLists } from "../types";
import { formatDay } from "./format";

const SUSPICIOUS_DROP_RATIO = 0.2;
// Small accounts can lose 20% through a handful of ordinary unfollows.
const MIN_SUSPICIOUS_DROP = 10;
const SUSPICIOUS_DATE_GAP_SECONDS = 365 * 24 * 60 * 60;

function findMissingParts(fileNames: string[]): string[] {
  const parts = new Set(
    fileNames.map((name) => Number(/^followers_(\d+)/i.exec(name)?.[1])).filter((part) => part > 0)
  );
  const highest = Math.max(0, ...parts);
  const missing: string[] = [];
  // Export part numbers are small; the cap keeps an oddly named file from producing a huge list.
  for (let part = 1; part < Math.min(highest, 100); part += 1) {
    if (!parts.has(part)) missing.push(`followers_${part}.json`);
  }
  return missing;
}

function describeDrop(label: string, before: number, after: number): string | null {
  const drop = before - after;
  if (drop < MIN_SUSPICIOUS_DROP || drop / before < SUSPICIOUS_DROP_RATIO) return null;
  return `Your ${label} count fell from ${before.toLocaleString()} to ${after.toLocaleString()}. The export may be incomplete, so check that you chose "All time" and selected every file.`;
}

function getEarliestDate(follows: DatedName[]): number {
  return follows.reduce((earliest, [, followedAt]) => Math.min(earliest, followedAt), Infinity);
}

/** Instagram can apply a short date range to followers while still exporting everyone you follow. */
function describeShortDateRange({ followers, followDates }: ImportResult): string | null {
  // A follower without a date could be an old one, so the range is only known when all have dates.
  if (!followers.length || followDates.followers.length < followers.length || !followDates.following.length) return null;
  const firstFollower = getEarliestDate(followDates.followers);
  const firstFollowing = getEarliestDate(followDates.following);
  if (firstFollower - firstFollowing < SUSPICIOUS_DATE_GAP_SECONDS) return null;
  const [followerDay, followingDay] = [firstFollower, firstFollowing].map((seconds) => formatDay(new Date(seconds * 1000)));
  return `Your earliest follower is from ${followerDay}, but you've followed people since ${followingDay}. Older followers may be missing, so check that you chose "All time" for the export's date range.`;
}

function sameNames(first: string[], second: string[]): boolean {
  if (first.length !== second.length) return false;
  const names = new Set(first);
  return second.every((name) => names.has(name));
}

/** Flags imports that would save misleading results, such as false unfollows from a partial export. */
export function getImportWarnings(result: ImportResult, previous?: RelationshipLists): string[] {
  const warnings: string[] = [];

  const missingParts = findMissingParts(result.importedFiles);
  if (missingParts.length) {
    warnings.push(`Some follower files look missing: ${missingParts.join(", ")}. Accounts in them would show up as not following you.`);
  }
  if (!result.followers.length) warnings.push("The followers list is empty.");
  if (!result.following.length) warnings.push("The following list is empty.");
  if (result.skippedEntries) {
    warnings.push(`${result.skippedEntries.toLocaleString()} ${result.skippedEntries === 1 ? "entry" : "entries"} had no readable username and will be left out.`);
  }

  const shortDateRange = describeShortDateRange(result);
  if (shortDateRange) warnings.push(shortDateRange);

  if (previous) {
    const drops = [
      describeDrop("followers", previous.followers.length, result.followers.length),
      describeDrop("following", previous.following.length, result.following.length)
    ];
    warnings.push(...drops.filter((drop) => drop !== null));
    if (sameNames(previous.followers, result.followers) && sameNames(previous.following, result.following)) {
      warnings.push("This is identical to your latest snapshot. You may have selected the same export again.");
    }
  }
  return warnings;
}
