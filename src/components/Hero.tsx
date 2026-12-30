import { useRef } from "react";
import { FileUp } from "lucide-react";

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
        <h1>Know who's following along.</h1>
        <p className="hero-copy">A clear picture of your follower relationships, without handing your Instagram password to a third party.</p>
        <button className="primary-button" onClick={() => inputRef.current?.click()}><FileUp size={17} /> Import Instagram data</button>
        <input ref={inputRef} className="hidden-input" type="file" accept=".zip,.json,application/zip,application/json" multiple aria-label="Instagram export files" onChange={(event) => handleChange(event.target)} />
        <p className="helper">Select the ZIP you downloaded from Instagram. It's opened on your device and never uploaded.</p>
        <details className="export-guide">
          <summary>How do I get this file?</summary>
          <ol>
            <li>In Instagram, open <b>Accounts Center → Your information and permissions</b> and request an export of your information.</li>
            <li>Choose <b>Followers and following</b>, format <b>JSON</b>, and date range <b>All time</b>. A shorter range leaves people out.</li>
            <li>When it's ready, download the ZIP and select it here. If it comes in several parts, select them all.</li>
            <li>Already unzipped? Select <b>following.json</b> and every <b>followers_1.json</b>, <b>followers_2.json</b>, and so on.</li>
          </ol>
        </details>
      </div>
      <svg className="overlap-diagram" viewBox="0 0 400 260" aria-hidden="true">
        <defs>
          <clipPath id="following-circle"><circle cx={140} cy={130} r={125} /></clipPath>
        </defs>
        <circle className="overlap-following" cx={140} cy={130} r={125} />
        <circle className="overlap-followers" cx={260} cy={130} r={125} />
        <circle className="overlap-mutual" cx={260} cy={130} r={125} clipPath="url(#following-circle)" />
        <text className="overlap-light-text" x={75} y={130}>You follow</text>
        <text className="overlap-light-text" x={200} y={130}>Mutual</text>
        <text className="overlap-dark-text" x={325} y={130}>Follow you</text>
      </svg>
    </section>
  );
}
