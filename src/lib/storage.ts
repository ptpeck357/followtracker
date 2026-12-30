import type { AccountSnapshot } from "../types";

const STORAGE_KEY = "follower-tracker:snapshots:v1";

export function loadSnapshots(): AccountSnapshot[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as AccountSnapshot[]) : [];
  } catch {
    return [];
  }
}

export function saveSnapshots(snapshots: AccountSnapshot[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshots));
}