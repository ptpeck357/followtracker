// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import App from "./App";

function exportFiles(followers: string[], following: string[]): File[] {
  const toEntry = (value: string) => ({ string_list_data: [{ value }] });
  return [
    new File([JSON.stringify(followers.map(toEntry))], "followers_1.json"),
    new File([JSON.stringify({ relationships_following: following.map(toEntry) })], "following.json")
  ];
}

async function selectFiles(files: File[]) {
  await userEvent.upload(screen.getByLabelText("Instagram export files"), files);
  return screen.findByRole("dialog", { name: "Review this import" });
}

async function importSnapshot(followers: string[], following: string[]) {
  const dialog = await selectFiles(exportFiles(followers, following));
  await userEvent.click(within(dialog).getByRole("button", { name: "Save snapshot" }));
}

function openTab(name: RegExp) {
  return userEvent.click(within(screen.getByRole("navigation", { name: "Connection lists" })).getByRole("button", { name }));
}

describe("App", () => {
  beforeAll(() => {
    // jsdom has no layout, so give the chart a fixed width.
    vi.stubGlobal(
      "ResizeObserver",
      class {
        constructor(private callback: ResizeObserverCallback) {}
        observe() {
          this.callback([{ contentRect: { width: 600 } } as ResizeObserverEntry], this as unknown as ResizeObserver);
        }
        disconnect() {}
      }
    );
    // jsdom has no modal dialog support.
    HTMLDialogElement.prototype.showModal = function () {
      this.open = true;
    };
    HTMLDialogElement.prototype.close = function () {
      this.open = false;
    };
  });

  beforeEach(() => {
    localStorage.clear();
    render(<App />);
  });

  afterEach(cleanup);

  it("lists people who don't follow back after an import", async () => {
    await importSnapshot(["ana", "ben"], ["ben", "dan"]);
    expect(screen.getByText("@dan")).toBeTruthy();
    expect(screen.queryByText("@ben")).toBeNull();
  });

  it("saves nothing when the preview is cancelled", async () => {
    const dialog = await selectFiles(exportFiles(["ana"], ["ben"]));
    await userEvent.click(within(dialog).getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByText("Your list will show up here")).toBeTruthy();
  });

  it("asks for a second import before showing unfollowers", async () => {
    await importSnapshot(["ana"], ["ben"]);
    await openTab(/Unfollowed you/);
    expect(screen.getByText("One more import needed")).toBeTruthy();
  });

  it("compares the latest import with whichever snapshot is chosen", async () => {
    await importSnapshot(["ana", "ben", "cat"], ["ben"]);
    await importSnapshot(["ben", "cat"], ["ben"]);
    await importSnapshot(["cat"], ["ben"]);
    await openTab(/Unfollowed you/);
    expect(screen.getByText("@ben")).toBeTruthy();
    expect(screen.queryByText("@ana")).toBeNull();

    const picker = screen.getByRole<HTMLSelectElement>("combobox", { name: /Changes since/ });
    await userEvent.selectOptions(picker, picker.options[1]);
    expect(screen.getByText("@ana")).toBeTruthy();
  });

  it("filters to follows from the last 30 days, even on the first import", async () => {
    const daysAgo = (days: number) => Math.floor(Date.now() / 1000) - days * 24 * 60 * 60;
    const toEntry = ([value, timestamp]: [string, number]) => ({ string_list_data: [{ value, timestamp }] });
    const followers: Array<[string, number]> = [["ana", daysAgo(3)], ["ben", daysAgo(200)]];
    const following: Array<[string, number]> = [["dan", daysAgo(5)], ["eve", daysAgo(90)]];
    const dialog = await selectFiles([
      new File([JSON.stringify(followers.map(toEntry))], "followers_1.json"),
      new File([JSON.stringify(following.map(toEntry))], "following.json")
    ]);
    await userEvent.click(within(dialog).getByRole("button", { name: "Save snapshot" }));
    expect(screen.getByText("@eve")).toBeTruthy();

    await userEvent.click(screen.getByRole("button", { name: "Last 30 days" }));
    expect(screen.getByText("@dan")).toBeTruthy();
    expect(screen.getByText(/^You followed /)).toBeTruthy();
    expect(screen.queryByText("@eve")).toBeNull();

    await openTab(/New followers/);
    expect(screen.getByText("@ana")).toBeTruthy();
    expect(screen.queryByText("@ben")).toBeNull();
  });

  it("explains when a snapshot has no follow dates", async () => {
    await importSnapshot(["ana"], ["ben"]);
    await userEvent.click(screen.getByRole("button", { name: "Last 30 days" }));
    expect(screen.getByText("No follow dates in this snapshot")).toBeTruthy();
    await openTab(/Unfollowed you/);
    expect(screen.getByText(/always compares snapshots/)).toBeTruthy();
  });

  it("charts followers once there are two snapshots", async () => {
    await importSnapshot(["ana", "ben"], ["ben"]);
    expect(screen.queryByText("Followers over time")).toBeNull();
    await importSnapshot(["ana", "ben", "cat"], ["ben"]);
    expect(screen.getByRole("img", { name: /from 2 to 3 across 2 snapshots/ })).toBeTruthy();
  });

  it("deletes history only after confirmation", async () => {
    await importSnapshot(["ana"], ["ben"]);
    await userEvent.click(screen.getByRole("button", { name: "Clear all" }));
    await userEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Cancel" }));
    expect(screen.getByText("Snapshot history")).toBeTruthy();

    await userEvent.click(screen.getByRole("button", { name: "Clear all" }));
    await userEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Clear all" }));
    expect(screen.queryByText("Snapshot history")).toBeNull();
  });
});
