import { useRef } from "react";
import { ArrowDownLeft, Check, FileUp, UserMinus } from "lucide-react";

type HeroProps = {
  onSelectFiles: (files: File[]) => void;
};

export function Hero({ onSelectFiles }: HeroProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  function handleChange(input: HTMLInputElement) {
    const files = Array.from(input.files ?? []);
    // Without a reset, choosing the same files again would not fire a change event.
    input.value = "";
    if (files.length) onSelectFiles(files);
  }

  return (
    <section className="hero">
      <div>
        <p className="eyebrow">YOUR INSTAGRAM, DECODED</p>
        <h1>Know who's<br /><em>following along.</em></h1>
        <p className="hero-copy">A clear picture of your follower relationships, without handing your Instagram password to a third party.</p>
        <button className="primary-button" onClick={() => inputRef.current?.click()}><FileUp size={17} /> Import Instagram data</button>
        <input ref={inputRef} className="hidden-input" type="file" accept=".json,application/json" multiple aria-label="Instagram JSON files" onChange={(event) => handleChange(event.target)} />
        <p className="helper">Select the follower and following JSON files from your Instagram export.</p>
        <details className="export-guide">
          <summary>How do I get these files?</summary>
          <ol>
            <li>In Instagram, open <b>Accounts Center → Your information and permissions</b> and request an export of your information.</li>
            <li>Choose <b>Followers and following</b>, format <b>JSON</b>, and date range <b>All time</b>. A shorter range leaves people out.</li>
            <li>Unzip the download and open <b>connections/followers_and_following</b>.</li>
            <li>Select <b>following.json</b> and every <b>followers_1.json</b>, <b>followers_2.json</b>, and so on.</li>
          </ol>
        </details>
      </div>
      <div className="hero-art" aria-hidden="true">
        <div className="orbit orbit-one" /><div className="orbit orbit-two" />
        <div className="profile-card"><div className="avatar">◎</div><div><b>your circle</b><small>connections, clarified</small></div><Check size={18} /></div>
        <div className="floating-chip chip-a"><UserMinus size={16} /> Not following back</div>
        <div className="floating-chip chip-b"><ArrowDownLeft size={16} /> Unfollowed</div>
      </div>
    </section>
  );
}
