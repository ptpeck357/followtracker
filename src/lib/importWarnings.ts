import type { ImportResult, RelationshipLists } from "../types";

const SUSPICIOUS_DROP_RATIO = 0.2;
// Small accounts can lose 20% through a handful of ordinary unfollows.
const MIN_SUSPICIOUS_DROP = 10;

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
