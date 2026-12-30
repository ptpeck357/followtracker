import type { DatedName, ImportResult } from "../types";
import { kindFromFileName, type ListKind } from "./exportFileNames";
import { extractListFiles, isZip } from "./exportZip";

type ParsedFollow = {
  username: string;
  followedAt: number | null;
};

type ParsedEntries = {
  follows: ParsedFollow[];
  skipped: number;
};

const LIST_KEYS: Record<ListKind, string[]> = {
  followers: ["relationships_followers", "followers"],
  following: ["relationships_following", "following"]
};

const USERNAME_PATTERN = /^[a-z0-9._]+$/;
const PROFILE_URL_PATTERN = /instagram\.com\/(?:_u\/)?([^/?#]+)/i;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function normalizeUsername(value: string): string {
  return value.trim().replace(/^@/, "").toLowerCase();
}

function toUsername(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const username = normalizeUsername(value);
  return USERNAME_PATTERN.test(username) ? username : null;
}

function usernameFromUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  return toUsername(PROFILE_URL_PATTERN.exec(value)?.[1]);
}

function toTimestamp(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) && value > 0 ? value : null;
}

/** Follower entries keep the username in `value`; newer following entries keep it in `title`. */
function readEntry(entry: unknown): ParsedFollow[] {
  if (!isRecord(entry)) return [];
  const items = Array.isArray(entry.string_list_data) ? entry.string_list_data.filter(isRecord) : [];
  const follows = items.flatMap((item) => {
    const username = toUsername(item.value);
    return username ? [{ username, followedAt: toTimestamp(item.timestamp) }] : [];
  });
  if (follows.length) return follows;
  const fallback = toUsername(entry.title) ?? items.map((item) => usernameFromUrl(item.href)).find(Boolean);
  return fallback ? [{ username: fallback, followedAt: toTimestamp(items[0]?.timestamp) }] : [];
}

function parseEntries(entries: unknown[]): ParsedEntries {
  const follows: ParsedFollow[] = [];
  let skipped = 0;
  for (const entry of entries) {
    const found = readEntry(entry);
    if (found.length) follows.push(...found);
    else skipped += 1;
  }
  return { follows, skipped };
}

function findList(data: unknown, kind: ListKind): unknown[] | null {
  if (!isRecord(data)) return null;
  for (const key of LIST_KEYS[kind]) {
    const value = data[key];
    if (Array.isArray(value)) return value;
    const nested = findList(value, kind);
    if (nested) return nested;
  }
  return null;
}

function findLists(data: unknown, fileName: string): Array<{ kind: ListKind; entries: unknown[] }> {
  if (Array.isArray(data)) {
    const kind = kindFromFileName(fileName);
    return kind ? [{ kind, entries: data }] : [];
  }
  return (["followers", "following"] as const).flatMap((kind) => {
    const entries = findList(data, kind);
    return entries ? [{ kind, entries }] : [];
  });
}

function getDatedNames(follows: Map<string, number | null>): DatedName[] {
  return [...follows].filter((follow): follow is DatedName => follow[1] !== null);
}

async function readJson(file: File): Promise<unknown> {
  const text = await file.text();
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(`${file.name} isn't valid JSON. It may be incomplete, so try extracting the export again.`);
  }
}

function assertJsonSelected(files: File[], jsonFiles: File[]): void {
  if (jsonFiles.length) return;
  const names = files.map((file) => file.name.toLowerCase());
  if (names.some((name) => name.endsWith(".zip"))) {
    throw new Error('This ZIP has no follower or following lists. Request an export that includes "Followers and following" in JSON format.');
  }
  if (names.some((name) => name.endsWith(".html"))) {
    throw new Error("This export is in HTML format. Request a new one from Instagram and choose JSON.");
  }
  throw new Error("Select your Instagram export ZIP, or the follower and following JSON files inside it.");
}

export async function readInstagramFiles(selectedFiles: File[]): Promise<ImportResult> {
  const looseFiles = selectedFiles.filter((file) => !isZip(file));
  const zippedFiles: File[] = [];
  for (const zip of selectedFiles.filter(isZip)) zippedFiles.push(...(await extractListFiles(zip)));

  const files = [...looseFiles, ...zippedFiles];
  const jsonFiles = files.filter((file) => file.name.toLowerCase().endsWith(".json"));
  assertJsonSelected([...selectedFiles, ...zippedFiles], jsonFiles);

  const lists: Record<ListKind, Map<string, number | null>> = { followers: new Map(), following: new Map() };
  const foundKinds = new Set<ListKind>();
  const importedFiles: string[] = [];
  const ignoredFiles = files.filter((file) => !jsonFiles.includes(file)).map((file) => file.name);
  let skippedEntries = 0;

  for (const file of jsonFiles) {
    const found = findLists(await readJson(file), file.name);
    (found.length ? importedFiles : ignoredFiles).push(file.name);
    for (const { kind, entries } of found) {
      const { follows, skipped } = parseEntries(entries);
      if (entries.length && !follows.length) {
        throw new Error(`Couldn't read any usernames from ${file.name}. Instagram may have changed its export format.`);
      }
      foundKinds.add(kind);
      skippedEntries += skipped;
      for (const { username, followedAt } of follows) {
        lists[kind].set(username, followedAt ?? lists[kind].get(username) ?? null);
      }
    }
  }

  if (!foundKinds.has("followers")) {
    throw new Error("Couldn't find your followers list. Select every followers file (followers_1.json, followers_2.json, …) along with following.json.");
  }
  if (!foundKinds.has("following")) {
    throw new Error("Couldn't find your following list. Select following.json along with your followers files.");
  }

  return {
    followers: [...lists.followers.keys()].sort(),
    following: [...lists.following.keys()].sort(),
    importedFiles,
    ignoredFiles,
    skippedEntries,
    followDates: { followers: getDatedNames(lists.followers), following: getDatedNames(lists.following) }
  };
}
