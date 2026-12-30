import { unzipSync } from "fflate";
import { kindFromFileName } from "./exportFileNames";

// The whole ZIP is held in memory, and exports that include photos and videos can be several gigabytes.
const MAX_ZIP_BYTES = 500 * 1024 * 1024;
const MAX_LIST_BYTES = 100 * 1024 * 1024;

export function isZip(file: File): boolean {
  return file.name.toLowerCase().endsWith(".zip");
}

function baseName(path: string): string {
  return path.slice(path.lastIndexOf("/") + 1);
}

/** Extracts only the follower and following lists, leaving everything else in the export unread. */
export async function extractListFiles(zip: File): Promise<File[]> {
  if (zip.size > MAX_ZIP_BYTES) {
    throw new Error(`${zip.name} is too large to open here. Request an export with only "Followers and following", or unzip it and select the JSON files.`);
  }

  const data = new Uint8Array(await zip.arrayBuffer());
  let hasHtmlLists = false;
  let entries: Record<string, Uint8Array>;
  try {
    entries = unzipSync(data, {
      filter: ({ name, originalSize }) => {
        const fileName = baseName(name).toLowerCase();
        // macOS adds a __MACOSX folder of metadata files with the same names.
        if (name.startsWith("__MACOSX/") || !kindFromFileName(fileName)) return false;
        if (fileName.endsWith(".html")) hasHtmlLists = true;
        return fileName.endsWith(".json") && originalSize <= MAX_LIST_BYTES;
      }
    });
  } catch {
    throw new Error(`${zip.name} couldn't be opened. The download may be incomplete, so try downloading it again.`);
  }

  const files = Object.entries(entries).map(([path, content]) => new File([new Uint8Array(content)], baseName(path)));
  if (!files.length && hasHtmlLists) {
    throw new Error("This export is in HTML format. Request a new one from Instagram and choose JSON.");
  }
  return files;
}
