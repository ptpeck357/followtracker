import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { AccountSnapshot } from "../types";
import { loadSnapshots, saveSnapshots } from "./storage";

const STORAGE_KEY = "follower-tracker:snapshots:v1";
const snapshot: AccountSnapshot = {
  id: "1",
  importedAt: "2026-01-01T00:00:00.000Z",
  followers: ["ana"],
  following: ["ben"],
  sourceFileName: "followers_1.json"
};

describe("snapshot storage", () => {
  let items: Map<string, string>;

  beforeEach(() => {
    items = new Map();
    vi.stubGlobal("localStorage", {
      getItem: (key: string) => items.get(key) ?? null,
      setItem: (key: string, value: string) => items.set(key, value)
    });
  });

  afterEach(() => vi.unstubAllGlobals());

  it("round-trips snapshots", () => {
    saveSnapshots([snapshot]);
    expect(loadSnapshots()).toEqual([snapshot]);
  });

  it("reads data saved under the original storage key", () => {
    items.set(STORAGE_KEY, JSON.stringify([snapshot]));
    expect(loadSnapshots()).toEqual([snapshot]);
  });

  it.each(["not json", "{}", "null"])("returns no snapshots for unusable data: %s", (raw) => {
    items.set(STORAGE_KEY, raw);
    expect(loadSnapshots()).toEqual([]);
  });

  it("drops damaged snapshots and keeps valid ones", () => {
    const damaged = [{ ...snapshot, followers: null }, { ...snapshot, importedAt: "yesterday-ish" }, null];
    items.set(STORAGE_KEY, JSON.stringify([...damaged, snapshot]));
    expect(loadSnapshots()).toEqual([snapshot]);
  });

  it("keeps valid follow dates and drops damaged ones", () => {
    const dated = { ...snapshot, recentFollows: { followers: [["ana", 1700000000]], following: [] } };
    const damaged = { ...snapshot, recentFollows: { followers: [["ana", "yesterday"]], following: [] } };
    items.set(STORAGE_KEY, JSON.stringify([dated, damaged]));
    expect(loadSnapshots()).toEqual([dated, snapshot]);
  });

  it("explains a failed save", () => {
    vi.stubGlobal("localStorage", {
      setItem: () => {
        throw new DOMException("full", "QuotaExceededError");
      }
    });
    expect(() => saveSnapshots([snapshot])).toThrow(/Storage may be full/);
  });
});
