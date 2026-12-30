import type { AccountSnapshot } from "../types";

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

export function loadSnapshots(): AccountSnapshot[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
    return Array.isArray(parsed) ? parsed.filter(isSnapshot) : [];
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
