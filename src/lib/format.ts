const dateFormatter = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });

export function formatDate(isoDate: string): string {
  return dateFormatter.format(new Date(isoDate));
}

const dayFormatter = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" });

export function formatDay(date: string | Date): string {
  return dayFormatter.format(new Date(date));
}

export function formatChange(change: number): string {
  if (change === 0) return "0";
  return `${change > 0 ? "+" : "−"}${Math.abs(change).toLocaleString()}`;
}
