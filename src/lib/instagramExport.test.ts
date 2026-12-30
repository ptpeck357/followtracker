import { describe, expect, it } from "vitest";
import { normalizeUsername, readInstagramFiles } from "./instagramExport";

function jsonFile(name: string, data: unknown): File {
  return new File([JSON.stringify(data)], name);
}

function followerEntry(value: string) {
  return { title: "", media_list_data: [], string_list_data: [{ href: `https://www.instagram.com/${value}`, value, timestamp: 1 }] };
}

function followingEntry(title: string) {
  return { title, string_list_data: [{ href: `https://www.instagram.com/_u/${title}`, timestamp: 1 }] };
}

const followersFile = jsonFile("followers_1.json", [followerEntry("ana"), followerEntry("ben")]);
const followingFile = jsonFile("following.json", { relationships_following: [followingEntry("ben"), followingEntry("dan")] });

describe("normalizeUsername", () => {
  it("trims, lowercases, and drops a leading @", () => {
    expect(normalizeUsername("  @Ana.B ")).toBe("ana.b");
  });
});

describe("readInstagramFiles", () => {
  it("reads usernames from both the value and title entry formats", async () => {
    expect(await readInstagramFiles([followersFile, followingFile])).toEqual({
      followers: ["ana", "ben"],
      following: ["ben", "dan"],
      importedFiles: ["followers_1.json", "following.json"],
      ignoredFiles: [],
      skippedEntries: 0
    });
  });

  it("merges split follower files and removes duplicates", async () => {
    const second = jsonFile("followers_2.json", [followerEntry("Ben"), followerEntry("cat")]);
    const result = await readInstagramFiles([followersFile, second, followingFile]);
    expect(result.followers).toEqual(["ana", "ben", "cat"]);
  });

  it("accepts one file containing both lists", async () => {
    const combined = jsonFile("export.json", {
      relationships_followers: [followerEntry("ana")],
      relationships_following: { relationships_following: [followingEntry("dan")] }
    });
    expect(await readInstagramFiles([combined])).toMatchObject({ followers: ["ana"], following: ["dan"] });
  });

  it("accepts names that browsers give repeated downloads", async () => {
    const renamed = jsonFile("followers_1 (2).json", [followerEntry("cat")]);
    expect((await readInstagramFiles([renamed, followingFile])).followers).toEqual(["cat"]);
  });

  it("ignores other export files that mention following", async () => {
    const hashtags = jsonFile("following_hashtags.json", [followerEntry("sunset")]);
    const result = await readInstagramFiles([followersFile, followingFile, hashtags]);
    expect(result.following).toEqual(["ben", "dan"]);
    expect(result.ignoredFiles).toEqual(["following_hashtags.json"]);
  });

  it("falls back to the profile link and counts unreadable entries", async () => {
    const file = jsonFile("followers_1.json", [
      { title: "", string_list_data: [{ href: "https://www.instagram.com/_u/linked.user?hl=en" }] },
      { title: "", string_list_data: [] },
      null
    ]);
    expect(await readInstagramFiles([file, followingFile])).toMatchObject({ followers: ["linked.user"], skippedEntries: 2 });
  });

  it("accepts a genuinely empty list", async () => {
    expect((await readInstagramFiles([jsonFile("followers_1.json", []), followingFile])).followers).toEqual([]);
  });

  it.each([
    ["followers", [followingFile], /find your followers list/],
    ["following", [followersFile], /find your following list/]
  ])("reports a missing %s list", async (_list, files, message) => {
    await expect(readInstagramFiles(files)).rejects.toThrow(message);
  });

  it("reports an unrecognized entry format instead of importing nothing", async () => {
    const unknown = jsonFile("followers_1.json", [{ account: "ana" }]);
    await expect(readInstagramFiles([unknown, followingFile])).rejects.toThrow(/changed its export format/);
  });

  it("names the file when JSON is malformed", async () => {
    await expect(readInstagramFiles([new File(["[{"], "followers_1.json"), followingFile])).rejects.toThrow(
      /followers_1\.json isn't valid JSON/
    );
  });

  it.each([
    ["export.zip", /Unzip the export first/],
    ["following.html", /HTML format/],
    ["photo.png", /Select the follower and following JSON files/]
  ])("explains what to do with %s", async (name, message) => {
    await expect(readInstagramFiles([new File([""], name)])).rejects.toThrow(message);
  });
});
