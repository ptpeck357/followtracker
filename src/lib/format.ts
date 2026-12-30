const dateFormatter = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });

export function formatDate(isoDate: string): string {
  return dateFormatter.format(new Date(isoDate));
}
