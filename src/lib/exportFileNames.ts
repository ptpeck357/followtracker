export type ListKind = "followers" | "following";

/**
 * Matches whole names such as `followers_1.json` or `following (2).json`. A looser match would
 * treat unrelated export files like `following_hashtags.json` as account lists.
 */
export function kindFromFileName(fileName: string): ListKind | null {
  const letters = fileName.toLowerCase().replace(/\.(json|html)$/, "").replace(/[^a-z]/g, "").replace(/copy$/, "");
  return letters === "followers" || letters === "following" ? letters : null;
}
