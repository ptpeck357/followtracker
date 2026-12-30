import { useState } from "react";
import { addSnapshot, removeSnapshot } from "../lib/snapshots";
import { loadSnapshots, saveSnapshots } from "../lib/storage";
import type { AccountSnapshot } from "../types";

export function useSnapshots() {
  const [snapshots, setSnapshots] = useState<AccountSnapshot[]>(loadSnapshots);

  /** Throws when the browser can't save, leaving the current state unchanged. */
  function update(change: (saved: AccountSnapshot[]) => AccountSnapshot[]): void {
    // Start from storage, not state, so a second open tab doesn't lose its imports.
    const next = change(loadSnapshots());
    saveSnapshots(next);
    setSnapshots(next);
  }

  return {
    snapshots,
    add: (snapshot: AccountSnapshot) => update((saved) => addSnapshot(saved, snapshot)),
    remove: (id: string) => update((saved) => removeSnapshot(saved, id)),
    clear: () => update(() => [])
  };
}
