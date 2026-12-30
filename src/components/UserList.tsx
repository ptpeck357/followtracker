import { useState } from "react";
import { ArrowUpRight } from "lucide-react";

const PAGE_SIZE = 100;

export function UserList({ usernames }: { usernames: string[] }) {
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const remaining = usernames.length - visibleCount;

  return (
    <>
      <ul className="user-list">
        {usernames.slice(0, visibleCount).map((name) => (
          <li className="user-row" key={name}>
            <div className="user-avatar" aria-hidden="true">{name.slice(0, 1).toUpperCase()}</div>
            <span>@{name}</span>
            <a href={`https://www.instagram.com/${encodeURIComponent(name)}/`} target="_blank" rel="noreferrer" aria-label={`View @${name} on Instagram`}>View profile <ArrowUpRight size={14} /></a>
          </li>
        ))}
      </ul>
      {remaining > 0 && (
        <button className="secondary-button show-more" onClick={() => setVisibleCount(visibleCount + PAGE_SIZE)}>
          Show more ({remaining.toLocaleString()} left)
        </button>
      )}
    </>
  );
}
