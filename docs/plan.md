# Product Plan: Followback

## 1. Product goal

Build a small, private tool that helps a person understand Instagram follow relationships:

- Accounts I follow that do not follow me back.
- Accounts that follow me but I do not follow back.
- Mutual followers.
- Accounts that appear to have unfollowed me between two snapshots.
- Accounts newly appearing as followers between two snapshots.

## 2. Product constraints and API reality

The first version will not depend on the official Instagram API. Meta's official Instagram APIs do not expose the complete follower and following lists needed for this use case on a personal account. Changing an account to Creator or Business does not automatically grant access to those complete lists.

Avoid collecting Instagram passwords, session cookies, or access tokens. Avoid scraping private or undocumented endpoints as a production dependency: these methods can break, trigger security checks, and create account or terms-of-service risks.

See [instagram-integration.md](instagram-integration.md) for the options reviewed and their sources.

The supported MVP data source is a user-provided Instagram data export in JSON format.

## 3. MVP user flow

1. User requests an Instagram data export containing follower and following information.
2. User downloads the ZIP file.
3. User selects the ZIP, or its extracted JSON files, in the app.
4. App previews the counts and warns about anything that looks incomplete.
5. User saves the import as a timestamped snapshot in browser local storage.
6. App compares the latest snapshot with the previous one, or an older one the user picks.
7. User searches, reviews, and exports each result list.

## 4. Functional requirements

### Import
- Accept JSON files from an Instagram export.
- Parse follower and following lists.
- Normalize usernames (trim whitespace, remove leading `@`, lowercase).
- Display a useful error when expected lists cannot be found.
- Never ask for Instagram credentials.

### Comparison
- `notFollowingBack = following - followers`
- `notFollowedBack = followers - following`
- `mutuals = following ∩ followers`
- `unfollowed = previousFollowers - currentFollowers`
- `newFollowers = currentFollowers - previousFollowers`

### History
- Store timestamped snapshots.
- Keep a bounded history (30 snapshots in MVP).
- Clearly explain that unfollow detection starts only after a baseline snapshot exists.
- Allow users to delete one snapshot or clear all history, with confirmation.

### User experience
- Responsive dashboard.
- Search within result lists.
- Export the active list as text.
- Show snapshot count and most recent import status.

## 5. Proposed architecture

### Frontend
- React
- TypeScript
- Vite
- Tailwind CSS (with custom CSS for the initial visual system)

### Data
- Browser local storage for MVP.
- No backend required initially.
- Future hosted version may use a backend and a database, but only after defining authentication, retention, encryption, and deletion requirements.

### Modules
- `src/types.ts`: shared domain types.
- `src/lib/instagramExport.ts`: parsing and normalization.
- `src/lib/exportZip.ts`: in-browser ZIP extraction.
- `src/lib/exportFileNames.ts`: recognizes follower and following files.
- `src/lib/importWarnings.ts`: checks for incomplete or repeated imports.
- `src/lib/comparison.ts`: relationship, change, and history calculations.
- `src/lib/recentFollows.ts`: follow dates and the last 30 days filter.
- `src/lib/snapshots.ts`: snapshot creation, limit, and removal.
- `src/lib/storage.ts`: validated local persistence.
- `src/hooks/useSnapshots.ts`: snapshot state for React.
- `src/components/`: interface components.
- `src/App.tsx`: connects state to components.

## 6. Future roadmap

### Phase 1 — MVP (current)
- [x] React + TypeScript scaffold.
- [x] JSON import and comparison UI.
- [x] Local snapshot storage.
- [x] Export active list.
- [x] Unfollower list and comparison with any saved snapshot.
- [x] Snapshot history with delete and clear-all.
- [x] Import preview, validation counts, and warnings.
- [x] Tests for parsing, comparison, warnings, and storage.
- [ ] Verify parser against multiple real Instagram export formats.

### Phase 2 — Reliability
- [x] Support ZIP upload and extraction in-browser.
- [x] Filter lists to follows from the last 30 days.
- [x] Chart follower counts over time.
- [x] Add interface tests for the main flows.
- [ ] Improve renamed, deactivated, and missing-account handling.
- [ ] Add CSV export and downloadable snapshot backup and restore.
- [ ] Move snapshots to IndexedDB if local storage proves too small for large accounts.
- [ ] Complete an accessibility and mobile usability review.

### Phase 3 — Optional hosted app
- Define account model and secure authentication.
- Choose database and hosting.
- Encrypt sensitive stored data and support deletion/export.
- Do not add automated Instagram collection unless a compliant, stable, documented method is confirmed.
- Add scheduled checks only if a permitted data source supports them.

## 7. Success criteria

- A user can import a valid export without manual JSON editing.
- Comparison results are mathematically correct.
- A second import identifies changes since the previous snapshot.
- The app works on desktop and mobile.
- No Instagram password or session credential is requested or stored.
