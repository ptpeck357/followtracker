import { useState, type KeyboardEvent, type PointerEvent } from "react";
import { useElementWidth } from "../hooks/useElementWidth";
import { getTicks, scaleLinear } from "../lib/chartScale";
import { formatChange, formatDate, formatDay } from "../lib/format";
import type { AccountSnapshot } from "../types";

const HEIGHT = 210;
const MARGIN = { top: 26, right: 26, bottom: 28, left: 52 };
const TOOLTIP_HALF_WIDTH = 80;

/** Expects at least two snapshots, ordered newest first. */
export function FollowerChart({ snapshots }: { snapshots: AccountSnapshot[] }) {
  const { ref, width } = useElementWidth<HTMLDivElement>();
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const ordered = [...snapshots].reverse();
  const times = ordered.map((snapshot) => Date.parse(snapshot.importedAt));
  const counts = ordered.map((snapshot) => snapshot.followers.length);
  const ticks = getTicks(counts);
  const lastIndex = ordered.length - 1;

  const right = width - MARGIN.right;
  const bottom = HEIGHT - MARGIN.bottom;
  const toY = (count: number) => scaleLinear(count, [ticks[0], ticks[ticks.length - 1]], [bottom, MARGIN.top]);
  const points = ordered.map((_, index) => ({
    x: scaleLinear(times[index], [Math.min(...times), Math.max(...times)], [MARGIN.left, right]),
    y: toY(counts[index])
  }));

  // A snapshot can be deleted while its point is active.
  const active = activeIndex !== null && activeIndex <= lastIndex ? activeIndex : null;

  function handlePointer(event: PointerEvent<SVGSVGElement>) {
    const x = event.clientX - event.currentTarget.getBoundingClientRect().left;
    const distances = points.map((point) => Math.abs(point.x - x));
    setActiveIndex(distances.indexOf(Math.min(...distances)));
  }

  function handleKey(event: KeyboardEvent) {
    const direction = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!direction) return;
    event.preventDefault();
    setActiveIndex(Math.min(lastIndex, Math.max(0, (active ?? lastIndex) + direction)));
  }

  return (
    <figure className="follower-chart">
      <figcaption>Followers over time</figcaption>
      <div className="chart-area" ref={ref}>
        {width > 0 && (
          <svg
            width={width}
            height={HEIGHT}
            role="img"
            tabIndex={0}
            aria-label={`Followers went from ${counts[0].toLocaleString()} to ${counts[lastIndex].toLocaleString()} across ${ordered.length} snapshots. The table below has every value.`}
            onPointerMove={handlePointer}
            onPointerDown={handlePointer}
            onPointerLeave={() => setActiveIndex(null)}
            onFocus={() => setActiveIndex((index) => index ?? lastIndex)}
            onBlur={() => setActiveIndex(null)}
            onKeyDown={handleKey}
          >
            {ticks.map((tick) => (
              <g key={tick}>
                <line className="chart-grid" x1={MARGIN.left} x2={right} y1={toY(tick)} y2={toY(tick)} />
                <text x={MARGIN.left - 10} y={toY(tick)} dy="0.35em" textAnchor="end">{tick.toLocaleString()}</text>
              </g>
            ))}
            <text x={MARGIN.left} y={HEIGHT - 6}>{formatDay(ordered[0].importedAt)}</text>
            <text x={right} y={HEIGHT - 6} textAnchor="end">{formatDay(ordered[lastIndex].importedAt)}</text>

            {active !== null && <line className="chart-crosshair" x1={points[active].x} x2={points[active].x} y1={MARGIN.top} y2={bottom} />}
            <polyline className="chart-line" points={points.map(({ x, y }) => `${x},${y}`).join(" ")} />
            <circle className="chart-point" cx={points[lastIndex].x} cy={points[lastIndex].y} r={4} />
            {active !== null && <circle className="chart-point" cx={points[active].x} cy={points[active].y} r={5} />}
            {active === null && (
              <text className="chart-value" x={points[lastIndex].x} y={points[lastIndex].y - 12} textAnchor="middle">{counts[lastIndex].toLocaleString()}</text>
            )}
          </svg>
        )}
        {active !== null && (
          <div className="chart-tooltip" style={{ left: Math.min(width - TOOLTIP_HALF_WIDTH, Math.max(TOOLTIP_HALF_WIDTH, points[active].x)) }}>
            <strong>{counts[active].toLocaleString()} followers</strong>
            <span>{formatDate(ordered[active].importedAt)}</span>
            {active > 0 && <span>{formatChange(counts[active] - counts[active - 1])} since previous</span>}
          </div>
        )}
      </div>
    </figure>
  );
}
