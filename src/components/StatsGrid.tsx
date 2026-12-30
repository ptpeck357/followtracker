import type { LucideIcon } from "lucide-react";

export type Stat = {
  label: string;
  /** Null when there isn't enough data yet, which is different from zero. */
  value: number | null;
  icon: LucideIcon;
};

export function StatsGrid({ stats }: { stats: Stat[] }) {
  return (
    <section className="stats-grid" aria-label="Summary">
      {stats.map(({ label, value, icon: Icon }) => (
        <article className="stat-card" key={label}>
          <div className="stat-icon"><Icon size={19} /></div>
          <p>{label}</p>
          <strong>{value === null ? "—" : value.toLocaleString()}</strong>
        </article>
      ))}
    </section>
  );
}
