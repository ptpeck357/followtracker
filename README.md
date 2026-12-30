# Followback

A private Instagram follower tracker. It compares the follower and following lists from your own Instagram data export, entirely in your browser.

## What it does

- Shows who you follow that doesn't follow you back, who you don't follow back, and mutual followers.
- Shows who unfollowed you and who is new since any earlier snapshot.
- Filters your lists to follows from the 30 days before an import, with the date of each. This works from the first import.
- Charts your follower count over time.
- Keeps a history of up to 30 snapshots with counts and changes, which you can delete one at a time or all at once.
- Reads the ZIP you download from Instagram directly, or its JSON files.
- Previews each import and warns about missing files, short date ranges, sudden drops, and repeated exports before anything is saved.
- Searches each list and exports it as text.

## Get your Instagram data

Menu names change from time to time, but the path is roughly:

1. In Instagram, open **Accounts Center → Your information and permissions** and request an export of your information.
2. Choose **Followers and following**, format **JSON**, and date range **All time**. A shorter range leaves people out and produces false unfollows.
3. In Followback, select the downloaded ZIP. If the export comes in several parts, select them all.

If you've already unzipped it, select `following.json` and **every** `followers_N.json` file from `connections/followers_and_following` instead.

Your first import is the baseline. Repeat the export later to see changes.

## Run locally

Requires Node.js 22.22.2+, 24.15+, or 26+.

```bash
npm install
npm run dev
```

| Command | Purpose |
| --- | --- |
| `npm run build` | Type-check and build for production |
| `npm test` | Run the Vitest suite once |
| `npm run test:watch` | Run tests on change |
| `npm run lint` | Run ESLint |

## Limitations

- **There is no live Instagram connection.** Meta's official API doesn't provide follower or following lists. See [docs/instagram-integration.md](docs/instagram-integration.md).
- Changes are inferred by comparing snapshots, so nothing before your first import can be detected.
- Instagram exports don't record when someone unfollows, so the "Last 30 days" filter doesn't apply to the unfollowed list.
- Snapshots saved before the filter was added have no follow dates. Import again to use it.
- Someone who changed username, deactivated their account, or blocked you can look like an unfollower.
- Snapshots are ordered by when you import them, so import older exports first.
- Use one Instagram account per browser profile. Snapshots from different accounts would be compared with each other.
- The parser is tested with synthetic files and has not yet been verified against a real export.

## Privacy

Imported data stays in this browser's local storage and is never uploaded. Clearing site data removes it. Followback never asks for an Instagram password, cookie, or token. The page does load its fonts from Google Fonts, which reveals your IP address to Google but no Instagram data.

## Code layout

- `src/lib/`: ZIP reading, parsing, comparison, import warnings, and storage. No React, and covered by tests.
- `src/hooks/useSnapshots.ts`: snapshot state and persistence.
- `src/components/`: interface components.
- `src/App.tsx`: connects them.

See [docs/plan.md](docs/plan.md) for the roadmap and [docs/todo.md](docs/todo.md) for open work.
