export type AccountSnapshot = {
  id: string;
  importedAt: string;
  followers: string[];
  following: string[];
  sourceFileName: string;
};

export type ImportResult = {
  followers: string[];
  following: string[];
};

export type Tab = "not-following-back" | "not-followed-back" | "new-followers" | "mutuals";