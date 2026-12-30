import { useMemo } from "react";
import { Trash2 } from "lucide-react";
import { buildHistory } from "../lib/comparison";
import { formatChange, formatDate } from "../lib/format";
import type { AccountSnapshot } from "../types";
import { FollowerChart } from "./FollowerChart";

type HistoryPanelProps = {
  snapshots: AccountSnapshot[];
  onDelete: (snapshot: AccountSnapshot) => void;
  onClear: () => void;
};

export function HistoryPanel({ snapshots, onDelete, onClear }: HistoryPanelProps) {
  const history = useMemo(() => buildHistory(snapshots), [snapshots]);
  if (!history.length) return null;

  return (
    <section className="content-card history-card">
      <div className="section-heading">
        <div><p className="eyebrow">OVER TIME</p><h2>Snapshot history</h2></div>
        <button className="secondary-button" onClick={onClear}><Trash2 size={14} /> Clear all</button>
      </div>
      {snapshots.length > 1 && <FollowerChart snapshots={snapshots} />}
      <div className="table-scroll">
        <table>
          <thead>
            <tr><th scope="col">Imported</th><th scope="col">Followers</th><th scope="col">Following</th><th scope="col">New</th><th scope="col">Unfollowed</th><th><span className="sr-only">Actions</span></th></tr>
          </thead>
          <tbody>
            {history.map(({ snapshot, changes }) => (
              <tr key={snapshot.id}>
                <th scope="row">{formatDate(snapshot.importedAt)}</th>
                <td>{snapshot.followers.length.toLocaleString()}</td>
                <td>{snapshot.following.length.toLocaleString()}</td>
                {changes ? (
                  <>
                    <td className="gained">{formatChange(changes.newFollowers.length)}</td>
                    <td className="lost">{formatChange(-changes.unfollowed.length)}</td>
                  </>
                ) : (
                  <td colSpan={2} className="baseline">Baseline</td>
                )}
                <td><button className="icon-button" onClick={() => onDelete(snapshot)} aria-label={`Delete snapshot from ${formatDate(snapshot.importedAt)}`}><Trash2 size={14} /></button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
