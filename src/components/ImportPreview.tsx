import { TriangleAlert } from "lucide-react";
import { getImportWarnings } from "../lib/importWarnings";
import type { AccountSnapshot, ImportResult } from "../types";
import { Modal } from "./Modal";

type ImportPreviewProps = {
  result: ImportResult;
  previous: AccountSnapshot | undefined;
  onSave: () => void;
  onCancel: () => void;
};

export function ImportPreview({ result, previous, onSave, onCancel }: ImportPreviewProps) {
  const warnings = getImportWarnings(result, previous);

  return (
    <Modal title="Review this import" onClose={onCancel}>
      <dl className="preview-counts">
        <div><dt>Followers</dt><dd>{result.followers.length.toLocaleString()}</dd></div>
        <div><dt>Following</dt><dd>{result.following.length.toLocaleString()}</dd></div>
      </dl>
      <p>Check that these roughly match the counts on your Instagram profile.</p>
      {!previous && <p>This will be your baseline. Unfollowers and new followers appear after your next import.</p>}
      {warnings.length > 0 && (
        <ul className="warning-list">
          {warnings.map((warning) => <li key={warning}><TriangleAlert size={15} /> <span>{warning}</span></li>)}
        </ul>
      )}
      {result.ignoredFiles.length > 0 && <p>Not used: {result.ignoredFiles.join(", ")}</p>}
      <div className="modal-actions">
        <button className="secondary-button" onClick={onCancel}>Cancel</button>
        <button className="primary-button" onClick={onSave}>Save snapshot</button>
      </div>
    </Modal>
  );
}
