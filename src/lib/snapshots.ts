import type { AccountSnapshot, ImportResult } from "../types";

export const MAX_SNAPSHOTS = 30;

export function createSnapshot(result: ImportResult): AccountSnapshot {
  return {
    id: crypto.randomUUID(),
    importedAt: new Date().toISOString(),
    followers: result.followers,
    following: result.following,
    sourceFileName: result.importedFiles.join(", ")
  };
}

export function addSnapshot(snapshots: AccountSnapshot[], snapshot: AccountSnapshot): AccountSnapshot[] {
  return [snapshot, ...snapshots].slice(0, MAX_SNAPSHOTS);
}

export function removeSnapshot(snapshots: AccountSnapshot[], id: string): AccountSnapshot[] {
  return snapshots.filter((snapshot) => snapshot.id !== id);
}
