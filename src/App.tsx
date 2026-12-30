import { useMemo, useState } from "react";
import { ArrowDownLeft, ShieldCheck, UserMinus, UserPlus, Users } from "lucide-react";
import { ConnectionsPanel } from "./components/ConnectionsPanel";
import { Hero } from "./components/Hero";
import { StatsGrid } from "./components/StatsGrid";
import { useSnapshots } from "./hooks/useSnapshots";
import { compareFollowers, compareRelationships } from "./lib/comparison";
import { formatDate } from "./lib/format";
import { readInstagramFiles } from "./lib/instagramExport";
import { createSnapshot } from "./lib/snapshots";
import type { RelationshipLists, Tab } from "./types";

const EMPTY_LISTS: RelationshipLists = { followers: [], following: [] };

function App() {
  const { snapshots, add } = useSnapshots();
  const [baselineId, setBaselineId] = useState<string | null>(null);
  const [error, setError] = useState("");

  const latest = snapshots[0];
  const olderSnapshots = snapshots.slice(1);
  const baseline = olderSnapshots.find((snapshot) => snapshot.id === baselineId) ?? olderSnapshots[0];

  const relationships = useMemo(() => compareRelationships(latest ?? EMPTY_LISTS), [latest]);
  const changes = useMemo(() => (latest && baseline ? compareFollowers(baseline, latest) : null), [latest, baseline]);

  const lists: Record<Tab, string[]> = {
    "not-following-back": relationships.notFollowingBack,
    "not-followed-back": relationships.notFollowedBack,
    unfollowed: changes?.unfollowed ?? [],
    "new-followers": changes?.newFollowers ?? [],
    mutuals: relationships.mutuals
  };
  const stats = [
    { label: "Followers", value: latest?.followers.length ?? null, icon: Users },
    { label: "Following", value: latest?.following.length ?? null, icon: UserPlus },
    { label: "Don't follow back", value: latest ? relationships.notFollowingBack.length : null, icon: UserMinus },
    { label: "Unfollowed you", value: changes?.unfollowed.length ?? null, icon: ArrowDownLeft }
  ];

  async function importFiles(files: File[]) {
    setError("");
    try {
      add(createSnapshot(await readInstagramFiles(files)));
      setBaselineId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Import failed. Check the selected files.");
    }
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="#"><span className="brand-mark">◎</span> follower<span>tracker</span></a>
        <div className="privacy"><ShieldCheck size={16} /> Private by design</div>
      </header>
      <Hero onSelectFiles={(files) => void importFiles(files)} />

      <section className="status-line" role="status">
        <span className="status-dot" />
        {latest ? `Last import: ${formatDate(latest.importedAt)}` : "Import your Instagram follower and following JSON files to get started."}
      </section>
      {error && <div className="error-banner" role="alert">{error}</div>}

      <StatsGrid stats={stats} />
      <ConnectionsPanel lists={lists} snapshots={snapshots} baseline={baseline} onBaselineChange={setBaselineId} />

      <footer><span>Follower Tracker · MVP</span><span>Data stays in this browser · No password required</span></footer>
    </main>
  );
}

export default App;
