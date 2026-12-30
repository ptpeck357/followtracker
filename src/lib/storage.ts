import type { AccountSnapshot, DatedName, FollowDates } from "../types";

// Predates the Followback name. Renaming it would orphan snapshots people already saved.
const STORAGE_KEY = "follower-tracker:snapshots:v1";

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

function isSnapshot(value: unknown): value is AccountSnapshot {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.id === "string" &&
    typeof candidate.importedAt === "string" &&
    !Number.isNaN(Date.parse(candidate.importedAt)) &&
    isStringArray(candidate.followers) &&
    isStringArray(candidate.following)
  );
}

function isDatedNameArray(value: unknown): value is DatedName[] {
  return (
    Array.isArray(value) &&
    value.every((item) => Array.isArray(item) && item.length === 2 && typeof item[0] === "string" && Number.isFinite(item[1]))
  );
}

function isFollowDates(value: unknown): value is FollowDates {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Record<string, unknown>;
  return isDatedNameArray(candidate.followers) && isDatedNameArray(candidate.following);
}

/** The lists are still useful without dates, so damaged dates don't discard the snapshot. */
function dropInvalidDates(snapshot: AccountSnapshot): AccountSnapshot {
  return isFollowDates(snapshot.recentFollows) ? snapshot : { ...snapshot, recentFollows: undefined };
}

export function loadSnapshots(): AccountSnapshot[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
    return Array.isArray(parsed) ? parsed.filter(isSnapshot).map(dropInvalidDates) : [];
  } catch {
    return [];
  }
}

export function saveSnapshots(snapshots: AccountSnapshot[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshots));
  } catch {
    throw new Error("Your browser couldn't save this change. Storage may be full or disabled. Try deleting older snapshots.");
  }
}
