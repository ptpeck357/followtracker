import { useState } from "react";
import { Clock3, Download, FileUp, Search } from "lucide-react";
import { downloadUsernames } from "../lib/download";
import { formatDate } from "../lib/format";
import { normalizeUsername } from "../lib/instagramExport";
import type { AccountSnapshot, Tab } from "../types";
import { UserList } from "./UserList";

const TABS: Array<{ id: Tab; label: string; comparesSnapshots?: boolean }> = [
  { id: "not-following-back", label: "Don't follow you back" },
  { id: "not-followed-back", label: "You don't follow back" },
  { id: "unfollowed", label: "Unfollowed you", comparesSnapshots: true },
  { id: "new-followers", label: "New followers", comparesSnapshots: true },
  { id: "mutuals", label: "Mutual followers" }
];

type ConnectionsPanelProps = {
  lists: Record<Tab, string[]>;
  snapshots: AccountSnapshot[];
  baseline: AccountSnapshot | undefined;
  onBaselineChange: (snapshotId: string) => void;
};

export function ConnectionsPanel({ lists, snapshots, baseline, onBaselineChange }: ConnectionsPanelProps) {
  const [activeTab, setActiveTab] = useState<Tab>("not-following-back");
  const [search, setSearch] = useState("");

  const [latest, ...olderSnapshots] = snapshots;
  const usernames = lists[activeTab];
  const query = normalizeUsername(search);
  const filtered = usernames.filter((name) => name.includes(query));
  const comparesSnapshots = TABS.some((tab) => tab.id === activeTab && tab.comparesSnapshots);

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
          <p>{query ? "Try another search." : "There are no accounts in this category."}</p>
        </div>
      );
    }
    return <UserList key={`${activeTab}:${query}`} usernames={filtered} />;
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
            {label} <span>{lists[id].length.toLocaleString()}</span>
          </button>
        ))}
      </nav>
      <div className="list-toolbar">
        <div className="searchbox"><Search size={16} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search usernames..." aria-label="Search usernames" /></div>
        <button className="secondary-button" onClick={() => downloadUsernames(`${activeTab}.txt`, usernames)} disabled={!usernames.length}><Download size={15} /> Export list</button>
      </div>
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
