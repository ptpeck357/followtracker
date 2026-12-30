import type { ImportResult } from "../types";

type InstagramEntry = {
  string_list_data?: Array<{ value?: string; href?: string }>;
  title?: string;
};

function normalizeUsername(value: string): string {
  return value.trim().replace(/^@/, "").toLowerCase();
}

function extractEntries(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const names = value.flatMap((item) => {
    const entry = item as InstagramEntry;
    const fromList = entry.string_list_data?.map((x) => x.value ?? "").filter(Boolean) ?? [];
    const title = entry.title ? [entry.title] : [];
    return [...fromList, ...title];
  });
  return [...new Set(names.map(normalizeUsername).filter(Boolean))].sort();
}

function findArray(root: unknown, keys: string[]): unknown[] | null {
  if (!root || typeof root !== "object") return null;
  const obj = root as Record<string, unknown>;
  for (const key of keys) if (Array.isArray(obj[key])) return obj[key] as unknown[];
  return null;
}

export function parseInstagramJson(text: string): ImportResult {
  const data: unknown = JSON.parse(text);
  const followers = findArray(data, ["relationships_followers", "followers"]);
  const followingContainer = data && typeof data === "object"
    ? (data as Record<string, unknown>).relationships_following ?? (data as Record<string, unknown>).following
    : null;

  let following: unknown[] | null = Array.isArray(followingContainer)
    ? followingContainer
    : findArray(followingContainer, ["relationships_following", "following"]);

  // Some exports wrap the following list in an object containing "relationships_following".
  if (!following && followingContainer && typeof followingContainer === "object") {
    const nested = (followingContainer as Record<string, unknown>).relationships_following;
    if (Array.isArray(nested)) following = nested;
  }

  if (!followers || !following) {
    throw new Error("Could not find both follower and following lists. Select the followers and following JSON files from your Instagram export.");
  }

  return { followers: extractEntries(followers), following: extractEntries(following) };
}

export async function readInstagramFiles(files: File[]): Promise<ImportResult> {
  const jsonFiles = files.filter((file) => file.name.toLowerCase().endsWith(".json"));
  if (jsonFiles.length === 0) throw new Error("Choose the Instagram JSON files, not the ZIP file.");
  let followers: string[] = [];
  let following: string[] = [];

  for (const file of jsonFiles) {
    const parsed = JSON.parse(await file.text()) as unknown;
    const baseName = file.name.toLowerCase();
    if (baseName.includes("follower")) {
      followers = [...new Set([...followers, ...extractEntries(parsed)])];
    } else if (baseName.includes("following")) {
      const container = parsed && typeof parsed === "object"
        ? (parsed as Record<string, unknown>).relationships_following ?? parsed
        : parsed;
      const entries = Array.isArray(container) ? container : findArray(container, ["relationships_following", "following"]) ?? [];
      following = [...new Set([...following, ...extractEntries(entries)])];
    }
  }

  if (!followers.length || !following.length) {
    throw new Error("Couldn't identify both lists. Select all follower JSON files and the following JSON file from your export.");
  }
  return { followers: followers.sort(), following: following.sort() };
}