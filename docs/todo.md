# TODO

## Next up — finish validating the MVP
- [ ] Test with a real Instagram JSON export (follower and following files).
- [ ] Confirm parser behavior for the exact export folder/file names.
- [x] Add unit tests for parsing, normalization, and set comparisons.
- [x] Add a visible first-import explanation: unfollows can only be detected after a second snapshot.
- [x] Add a snapshot history view with import date and follower/following counts.
- [x] Add a delete-one-snapshot and clear-all-history action with confirmation.

## Import improvements
- [x] Support uploading the Instagram ZIP directly and extracting JSON in the browser.
- [x] Handle split follower files (for example, `followers_1.json`, `followers_2.json`).
- [x] Detect malformed JSON and partial exports.
- [x] Show a preview of counts before saving the snapshot.
- [x] Warn if a new snapshot has unexpectedly fewer records.
- [ ] Let users set the export date, so older exports can be imported out of order.

## Comparison improvements
- [x] Extract comparison logic into a dedicated module.
- [x] Add tests for newly followed, unfollowed, mutual, and non-mutual cases.
- [x] Choose which older snapshot to compare the latest with.
- [ ] Compare any two snapshots, not only against the latest.
- [ ] Handle username changes and deactivated accounts (the app currently only explains them).
- [x] Filter lists to follows from the last 30 days.
- [ ] Warn when every follow in a first import is recent, which suggests the export wasn't "All time".
- [x] Chart follower counts over time.
- [ ] Add CSV export.

## Product and engineering
- [x] Upgrade React, Vite, Tailwind, and ESLint to their current major versions.
- [ ] Move from TypeScript 6.0 to 7 once `typescript-eslint` supports it (8.79 requires TypeScript below 6.1).
- [x] Add interface tests for importing, comparing, and deleting.
- [ ] Add lint, test, and build checks to CI.
- [ ] Add automated formatting.
- [ ] Self-host fonts so the app makes no third-party requests.
- [ ] Support tracking more than one Instagram account without mixing snapshots.
- [ ] Add accessibility review for keyboard navigation and contrast.
- [ ] Add README screenshots.
- [ ] Decide whether a backend is actually needed before implementing hosted accounts.
- [x] Review current Meta API capabilities ([findings](instagram-integration.md)).
- [ ] Check whether Meta's Export Your Information archive includes follower lists.

## Explicit non-goals for MVP
- Do not request or store Instagram passwords.
- Do not store Instagram session cookies or private access tokens.
- Do not depend on undocumented endpoints or scraping for production functionality.
