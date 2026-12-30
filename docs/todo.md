# TODO

## Next up — validate the MVP
- [ ] Test with a real Instagram JSON export (follower and following files).
- [ ] Confirm parser behavior for the exact export folder/file names.
- [ ] Add unit tests for parsing, normalization, and set comparisons.
- [ ] Add a visible first-import explanation: unfollows can only be detected after a second snapshot.
- [ ] Add a snapshot history view with import date and follower/following counts.
- [ ] Add a delete-one-snapshot and clear-all-history action with confirmation.

## Import improvements
- [ ] Support uploading the Instagram ZIP directly and extracting JSON in the browser.
- [ ] Handle split follower files (for example, `followers_1.json`, `followers_2.json`).
- [ ] Detect malformed JSON and partial exports.
- [ ] Show a preview of counts before saving the snapshot.
- [ ] Warn if a new snapshot has unexpectedly fewer records.

## Comparison improvements
- [ ] Extract comparison logic into a dedicated module.
- [ ] Add tests for newly followed, unfollowed, mutual, and non-mutual cases.
- [ ] Consider username changes and deactivated accounts.
- [ ] Add date range and snapshot-to-snapshot comparison selection.
- [ ] Add CSV export.

## Product and engineering
- [ ] Add automated formatting and lint checks to CI.
- [ ] Add accessibility review for keyboard navigation and contrast.
- [ ] Add README screenshots and setup notes.
- [ ] Decide whether a backend is actually needed before implementing hosted accounts.
- [ ] Review Meta platform terms and current API capabilities before considering any integration.

## Explicit non-goals for MVP
- [ ] Do not request or store Instagram passwords.
- [ ] Do not store Instagram session cookies or private access tokens.
- [ ] Do not depend on undocumented endpoints or scraping for production functionality.
