import { useState } from "react";
import { CalendarDays, Clock3, Download, FileUp, Search } from "lucide-react";
import { downloadUsernames } from "../lib/download";
import { formatDate, formatDay } from "../lib/format";
import { normalizeUsername } from "../lib/instagramExport";
import { getRecentWindow, RECENT_DAYS } from "../lib/recentFollows";
import type { AccountSnapshot, DatedName, RecentTab, Tab } from "../types";
import { UserList } from "./UserList";

const TABS: Array<{ id: Tab; label: string; comparesSnapshots?: boolean }> = [
  { id: "not-following-back", label: "Don't follow you back" },
  { id: "not-followed-back", label: "You don't follow back" },
  { id: "unfollowed", label: "Unfollowed you", comparesSnapshots: true },
  { id: "new-followers", label: "New followers", comparesSnapshots: true },
  { id: "mutuals", label: "Mutual followers" }
];

const RECENT_TABS: Record<RecentTab, { summary: string; datePrefix: string }> = {
  "not-following-back": { summary: "People you followed who don't follow you back", datePrefix: "You followed" },
  "not-followed-back": { summary: "People who followed you that you don't follow back", datePrefix: "Followed you" },
  "new-followers": { summary: "Everyone who followed you and still does", datePrefix: "Followed you" },
  mutuals: { summary: "People who became mutual followers", datePrefix: "Mutual since" }
};

type ConnectionsPanelProps = {
  lists: Record<Tab, string[]>;
  /** Null when the latest snapshot has no follow dates. */
  recentLists: Record<RecentTab, DatedName[]> | null;
  snapshots: AccountSnapshot[];
  baseline: AccountSnapshot | undefined;
  onBaselineChange: (snapshotId: string) => void;
};

export function ConnectionsPanel({ lists, recentLists, snapshots, baseline, onBaselineChange }: ConnectionsPanelProps) {
  const [activeTab, setActiveTab] = useState<Tab>("not-following-back");
  const [search, setSearch] = useState("");
  const [recentOnly, setRecentOnly] = useState(false);

  const [latest, ...olderSnapshots] = snapshots;
  const recentTab = recentOnly && activeTab !== "unfollowed" ? activeTab : null;
  const recentDates = new Map(recentTab ? recentLists?.[recentTab] : []);
  const usernames = recentTab ? [...recentDates.keys()] : lists[activeTab];
  const query = normalizeUsername(search);
  const filtered = usernames.filter((name) => name.includes(query));
  const comparesSnapshots = !recentTab && TABS.some((tab) => tab.id === activeTab && tab.comparesSnapshots);

  function getCount(tab: Tab): string {
    if (!recentOnly || tab === "unfollowed") return lists[tab].length.toLocaleString();
    return recentLists ? recentLists[tab].length.toLocaleString() : "—";
  }

  function getFollowDetail(name: string): string | undefined {
    const followedAt = recentDates.get(name);
    if (!recentTab || followedAt === undefined) return undefined;
    return `${RECENT_TABS[recentTab].datePrefix} ${formatDay(new Date(followedAt * 1000))}`;
  }

  function renderRecentNote() {
    if (!latest || !recentTab || !recentLists) return null;
    const { start, end } = getRecentWindow(latest.importedAt);
    return (
      <div className="comparison-note">
        <p>{RECENT_TABS[recentTab].summary}, {formatDay(start)} – {formatDay(end)}.</p>
      </div>
    );
  }

  function renderList() {
    if (!latest) {
      return (
        <div className="empty-state">
          <div className="empty-icon"><FileUp size={24} /></div>
          <h3>Your list will show up here</h3>
          <p>Import an Instagram data export to see who follows you back.</p>
        </div>
      );
    }
    if (recentTab && !recentLists) {
      return (
        <div className="empty-state compact">
          <h3>No follow dates in this snapshot</h3>
          <p>It was saved before Followback tracked dates, or the export didn't include them. Import your export again to use this filter.</p>
        </div>
      );
    }
    if (comparesSnapshots && !baseline) {
      return (
        <div className="empty-state compact">
          <h3>One more import needed</h3>
          <p>Your first snapshot is the baseline. Import a newer export later to see who followed or unfollowed you since.</p>
        </div>
      );
    }
    if (!filtered.length) {
      return (
        <div className="empty-state compact">
          <h3>{query ? "No matching usernames" : "Nothing to show"}</h3>
          <p>{query ? "Try another search." : recentTab ? `No one in this category from the last ${RECENT_DAYS} days.` : "There are no accounts in this category."}</p>
        </div>
      );
    }
    return <UserList key={`${activeTab}:${recentOnly}:${query}`} usernames={filtered} getDetail={recentTab ? getFollowDetail : undefined} />;
  }

  return (
    <section className="content-card">
      <div className="section-heading">
        <div><p className="eyebrow">RELATIONSHIP BREAKDOWN</p><h2>Your connections</h2></div>
        <span className="snapshot-pill"><Clock3 size={14} /> {snapshots.length} snapshot{snapshots.length === 1 ? "" : "s"}</span>
      </div>
      <nav className="tabs" aria-label="Connection lists">
        {TABS.map(({ id, label }) => (
          <button key={id} className={activeTab === id ? "tab active" : "tab"} aria-current={activeTab === id ? "true" : undefined} onClick={() => setActiveTab(id)}>
            {label} <span>{getCount(id)}</span>
          </button>
        ))}
      </nav>
      <div className="list-toolbar">
        <div className="searchbox"><Search size={16} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search usernames..." aria-label="Search usernames" /></div>
        <button className="secondary-button recent-toggle" aria-pressed={recentOnly} onClick={() => setRecentOnly(!recentOnly)} disabled={!latest}><CalendarDays size={15} /> Last {RECENT_DAYS} days</button>
        <button className="secondary-button" onClick={() => downloadUsernames(`${activeTab}${recentTab ? `-last-${RECENT_DAYS}-days` : ""}.txt`, usernames)} disabled={!usernames.length}><Download size={15} /> Export list</button>
      </div>
      {recentOnly && activeTab === "unfollowed" && (
        <div className="comparison-note"><p>Instagram doesn't record when someone unfollows, so this list always compares snapshots.</p></div>
      )}
      {renderRecentNote()}
      {comparesSnapshots && baseline && (
        <div className="comparison-note">
          <label>
            Changes since{" "}
            <select value={baseline.id} onChange={(event) => onBaselineChange(event.target.value)}>
              {olderSnapshots.map((snapshot) => <option key={snapshot.id} value={snapshot.id}>{formatDate(snapshot.importedAt)}</option>)}
            </select>
          </label>
          <p>Accounts that changed username, were deactivated, or blocked you can also appear as changes.</p>
        </div>
      )}
      {renderList()}
    </section>
  );
}
