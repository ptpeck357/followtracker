import type { ImportResult } from "../types";

type ListKind = "followers" | "following";

type ParsedEntries = {
  usernames: string[];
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

/** Follower entries keep the username in `value`; newer following entries keep it in `title`. */
function readEntry(entry: unknown): string[] {
  if (!isRecord(entry)) return [];
  const items = Array.isArray(entry.string_list_data) ? entry.string_list_data.filter(isRecord) : [];
  const values = items.map((item) => toUsername(item.value)).filter((name) => name !== null);
  if (values.length) return values;
  const fallback = toUsername(entry.title) ?? items.map((item) => usernameFromUrl(item.href)).find(Boolean);
  return fallback ? [fallback] : [];
}

function parseEntries(entries: unknown[]): ParsedEntries {
  const usernames: string[] = [];
  let skipped = 0;
  for (const entry of entries) {
    const names = readEntry(entry);
    if (names.length) usernames.push(...names);
    else skipped += 1;
  }
  return { usernames, skipped };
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

/**
 * Matches whole names such as `followers_1.json` or `following (2).json`. A looser match would
 * treat unrelated export files like `following_hashtags.json` as account lists.
 */
function kindFromFileName(fileName: string): ListKind | null {
  const letters = fileName.toLowerCase().replace(/\.json$/, "").replace(/[^a-z]/g, "").replace(/copy$/, "");
  return letters === "followers" || letters === "following" ? letters : null;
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
    throw new Error("Unzip the export first, then select the follower and following JSON files inside it.");
  }
  if (names.some((name) => name.endsWith(".html"))) {
    throw new Error("This export is in HTML format. Request a new one from Instagram and choose JSON.");
  }
  throw new Error("Select the follower and following JSON files from your Instagram export.");
}

export async function readInstagramFiles(files: File[]): Promise<ImportResult> {
  const jsonFiles = files.filter((file) => file.name.toLowerCase().endsWith(".json"));
  assertJsonSelected(files, jsonFiles);

  const lists: Record<ListKind, Set<string>> = { followers: new Set(), following: new Set() };
  const foundKinds = new Set<ListKind>();
  const importedFiles: string[] = [];
  const ignoredFiles = files.filter((file) => !jsonFiles.includes(file)).map((file) => file.name);
  let skippedEntries = 0;

  for (const file of jsonFiles) {
    const found = findLists(await readJson(file), file.name);
    (found.length ? importedFiles : ignoredFiles).push(file.name);
    for (const { kind, entries } of found) {
      const { usernames, skipped } = parseEntries(entries);
      if (entries.length && !usernames.length) {
        throw new Error(`Couldn't read any usernames from ${file.name}. Instagram may have changed its export format.`);
      }
      foundKinds.add(kind);
      skippedEntries += skipped;
      usernames.forEach((name) => lists[kind].add(name));
    }
  }

  if (!foundKinds.has("followers")) {
    throw new Error("Couldn't find your followers list. Select every followers file (followers_1.json, followers_2.json, …) along with following.json.");
  }
  if (!foundKinds.has("following")) {
    throw new Error("Couldn't find your following list. Select following.json along with your followers files.");
  }

  return {
    followers: [...lists.followers].sort(),
    following: [...lists.following].sort(),
    importedFiles,
    ignoredFiles,
    skippedEntries
  };
}
