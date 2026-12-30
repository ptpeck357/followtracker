import { strToU8, zipSync } from "fflate";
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
      skippedEntries: 0,
      followDates: { followers: [["ana", 1], ["ben", 1]], following: [["ben", 1], ["dan", 1]] }
    });
  });

  it("leaves out missing or invalid follow dates", async () => {
    const file = jsonFile("followers_1.json", [
      { string_list_data: [{ value: "ana" }] },
      { string_list_data: [{ value: "ben", timestamp: 0 }] },
      { string_list_data: [{ value: "cat", timestamp: 1700000000 }] }
    ]);
    const result = await readInstagramFiles([file, followingFile]);
    expect(result.followers).toEqual(["ana", "ben", "cat"]);
    expect(result.followDates.followers).toEqual([["cat", 1700000000]]);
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
    ["following.html", /HTML format/],
    ["photo.png", /Select your Instagram export ZIP/]
  ])("explains what to do with %s", async (name, message) => {
    await expect(readInstagramFiles([new File([""], name)])).rejects.toThrow(message);
  });
});

describe("readInstagramFiles with a ZIP", () => {
  const folder = "connections/followers_and_following";
  const followers = strToU8(JSON.stringify([followerEntry("ana")]));
  const following = strToU8(JSON.stringify({ relationships_following: [followingEntry("dan")] }));

  function zipFile(entries: Record<string, Uint8Array>): File {
    return new File([zipSync(entries)], "instagram-export.zip");
  }

  it("reads only the follower and following lists", async () => {
    const zip = zipFile({
      [`${folder}/followers_1.json`]: followers,
      [`${folder}/following.json`]: following,
      [`${folder}/following_hashtags.json`]: strToU8("not json"),
      "__MACOSX/followers_1.json": strToU8("not json"),
      "media/photo.jpg": strToU8("binary")
    });
    expect(await readInstagramFiles([zip])).toEqual({
      followers: ["ana"],
      following: ["dan"],
      importedFiles: ["followers_1.json", "following.json"],
      ignoredFiles: [],
      skippedEntries: 0,
      followDates: { followers: [["ana", 1]], following: [["dan", 1]] }
    });
  });

  it("combines an export split across several ZIPs", async () => {
    const zips = [zipFile({ "followers_1.json": followers }), zipFile({ "following.json": following })];
    expect(await readInstagramFiles(zips)).toMatchObject({ followers: ["ana"], following: ["dan"] });
  });

  it("explains an HTML export", async () => {
    const zip = zipFile({ [`${folder}/followers_1.html`]: strToU8("<html>") });
    await expect(readInstagramFiles([zip])).rejects.toThrow(/HTML format/);
  });

  it("explains a ZIP without the lists", async () => {
    await expect(readInstagramFiles([zipFile({ "media/photo.jpg": strToU8("x") })])).rejects.toThrow(/no follower or following lists/);
  });

  it("explains a damaged ZIP", async () => {
    await expect(readInstagramFiles([new File(["broken"], "export.zip")])).rejects.toThrow(/couldn't be opened/);
  });
});
