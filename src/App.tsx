import { useMemo, useRef, useState } from "react";
import { ArrowDownLeft, ArrowUpRight, Check, Clock3, Download, FileUp, Search, ShieldCheck, Users, UserMinus, UserPlus } from "lucide-react";
import { readInstagramFiles } from "./lib/instagramExport";
import { loadSnapshots, saveSnapshots } from "./lib/storage";
import type { AccountSnapshot, Tab } from "./types";

const initialSnapshots = loadSnapshots();

function App() {
  const [snapshots, setSnapshots] = useState<AccountSnapshot[]>(initialSnapshots);
  const [activeTab, setActiveTab] = useState<Tab>("not-following-back");
  const [search, setSearch] = useState("");
  const [message, setMessage] = useState("Import your Instagram follower and following JSON files to get started.");
  const [error, setError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const latest = snapshots[0];
  const previous = snapshots[1];

  const current = useMemo(() => {
    if (!latest) return { followers: [], following: [] };
    const followers = new Set(latest.followers);
    const following = new Set(latest.following);
    const prevFollowers = new Set(previous?.followers ?? []);
    const notFollowingBack = latest.following.filter((name) => !followers.has(name));
    const notFollowedBack = latest.followers.filter((name) => !following.has(name));
    const newFollowers = previous ? latest.followers.filter((name) => !prevFollowers.has(name)) : [];
    const unfollowed = previous ? previous.followers.filter((name) => !followers.has(name)) : [];
    const mutuals = latest.following.filter((name) => followers.has(name));
    return { followers: latest.followers, following: latest.following, notFollowingBack, notFollowedBack, newFollowers, unfollowed, mutuals };
  }, [latest, previous]);

  const lists: Record<Tab, string[]> = {
    "not-following-back": current.notFollowingBack ?? [],
    "not-followed-back": current.notFollowedBack ?? [],
    "new-followers": current.newFollowers ?? [],
    mutuals: current.mutuals ?? []
  };
  const filtered = (lists[activeTab] ?? []).filter((name) => name.includes(search.trim().toLowerCase()));
  const titles: Record<Tab, string> = {
    "not-following-back": "Don't follow you back",
    "not-followed-back": "You don't follow back",
    "new-followers": "New followers",
    mutuals: "Mutual followers"
  };

  async function importFiles(files: FileList | null) {
    if (!files?.length) return;
    setError("");
    try {
      const result = await readInstagramFiles(Array.from(files));
      const snapshot: AccountSnapshot = {
        id: crypto.randomUUID(),
        importedAt: new Date().toISOString(),
        followers: result.followers,
        following: result.following,
        sourceFileName: Array.from(files).map((f) => f.name).join(", ")
      };
      const next = [snapshot, ...snapshots].slice(0, 30);
      setSnapshots(next);
      saveSnapshots(next);
      setMessage(`Imported ${result.followers.length.toLocaleString()} followers and ${result.following.length.toLocaleString()} following.`);
      setActiveTab("not-following-back");
      setSearch("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Import failed. Check the selected files.");
    } finally {
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  function exportList() {
    const blob = new Blob([lists[activeTab].map((name) => `@${name}`).join("\n")], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${activeTab}.txt`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  const unfollowedCount = current.unfollowed?.length ?? 0;
  const stats = [
    { label: "Followers", value: current.followers.length, icon: Users },
    { label: "Following", value: current.following.length, icon: UserPlus },
    { label: "Don't follow back", value: current.notFollowingBack?.length ?? 0, icon: UserMinus },
    { label: "Recently unfollowed", value: unfollowedCount, icon: ArrowDownLeft }
  ];

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="#"><span className="brand-mark">◎</span> follower<span>tracker</span></a>
        <div className="privacy"><ShieldCheck size={16} /> Private by design</div>
      </header>
      <section className="hero">
        <div>
          <p className="eyebrow">YOUR INSTAGRAM, DECODED</p>
          <h1>Know who's<br /><em>following along.</em></h1>
          <p className="hero-copy">A clear picture of your follower relationships, without handing your Instagram password to a third party.</p>
          <button className="primary-button" onClick={() => inputRef.current?.click()}><FileUp size={17} /> Import Instagram data</button>
          <input ref={inputRef} className="hidden-input" type="file" accept=".json,application/json" multiple onChange={(e) => void importFiles(e.target.files)} />
          <p className="helper">Select the follower and following JSON files from your Instagram export.</p>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="orbit orbit-one" /><div className="orbit orbit-two" />
          <div className="profile-card"><div className="avatar">◎</div><div><b>your circle</b><small>connections, clarified</small></div><Check size={18} /></div>
          <div className="floating-chip chip-a"><UserMinus size={16} /> Not following back</div>
          <div className="floating-chip chip-b"><ArrowDownLeft size={16} /> Unfollowed</div>
        </div>
      </section>

      <section className="status-line"><span className="status-dot" />{message}</section>
      {error && <div className="error-banner">{error}</div>}

      <section className="stats-grid">
        {stats.map(({ label, value, icon: Icon }) => <article className="stat-card" key={label}><div className="stat-icon"><Icon size={19} /></div><p>{label}</p><strong>{value.toLocaleString()}</strong></article>)}
      </section>

      <section className="content-card">
        <div className="section-heading"><div><p className="eyebrow">RELATIONSHIP BREAKDOWN</p><h2>Your connections</h2></div><span className="snapshot-pill"><Clock3 size={14} /> {snapshots.length} snapshot{snapshots.length === 1 ? "" : "s"}</span></div>
        <nav className="tabs">
          {(["not-following-back", "not-followed-back", "new-followers", "mutuals"] as Tab[]).map((tab) => <button key={tab} className={activeTab === tab ? "tab active" : "tab"} onClick={() => setActiveTab(tab)}>{titles[tab]} <span>{lists[tab].length}</span></button>)}
        </nav>
        <div className="list-toolbar"><div className="searchbox"><Search size={16} /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search usernames..." /></div><button className="secondary-button" onClick={exportList} disabled={!latest}><Download size={15} /> Export list</button></div>
        {!latest ? <div className="empty-state"><div className="empty-icon"><FileUp size={24} /></div><h3>Your list will show up here</h3><p>Import an Instagram data export to see who follows you back.</p></div> :
          filtered.length ? <div className="user-list">{filtered.map((name) => <div className="user-row" key={name}><div className="user-avatar">{name.slice(0, 1).toUpperCase()}</div><span>@{name}</span><a href={`https://www.instagram.com/${encodeURIComponent(name)}/`} target="_blank" rel="noreferrer">View profile <ArrowUpRight size={14} /></a></div>)}</div> :
          <div className="empty-state compact"><h3>{search ? "No matching usernames" : "Nothing to show"}</h3><p>{search ? "Try another search." : activeTab === "new-followers" ? "New followers appear after you import a second snapshot." : "There are no accounts in this category."}</p></div>}
      </section>

      <footer><span>Follower Tracker · MVP</span><span>Data stays in this browser · No password required</span></footer>
    </main>
  );
}

export default App;