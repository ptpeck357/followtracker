import type { AccountSnapshot, ImportResult } from "../types";
import { selectRecentFollows } from "./recentFollows";

export const MAX_SNAPSHOTS = 30;

export function createSnapshot(result: ImportResult): AccountSnapshot {
  const importedAt = new Date().toISOString();
  return {
    id: crypto.randomUUID(),
    importedAt,
    followers: result.followers,
    following: result.following,
    sourceFileName: result.importedFiles.join(", "),
    recentFollows: selectRecentFollows(result, result.followDates, importedAt)
  };
}

export function addSnapshot(snapshots: AccountSnapshot[], snapshot: AccountSnapshot): AccountSnapshot[] {
  return [snapshot, ...snapshots].slice(0, MAX_SNAPSHOTS);
}

export function removeSnapshot(snapshots: AccountSnapshot[], id: string): AccountSnapshot[] {
  return snapshots.filter((snapshot) => snapshot.id !== id);
}
