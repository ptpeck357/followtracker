export function downloadUsernames(fileName: string, usernames: string[]): void {
  const blob = new Blob([usernames.map((name) => `@${name}`).join("\n")], { type: "text/plain" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  anchor.click();
  URL.revokeObjectURL(url);
}
