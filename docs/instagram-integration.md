# Instagram integration research

Reviewed 30 December 2026.

**Conclusion:** no official route was found that gives an app a personal account's follower and following lists. JSON import remains the data source.

| Option | Finding | Usable? |
| --- | --- | --- |
| [Instagram API: IG User](https://developers.facebook.com/documentation/instagram-platform/instagram-graph-api/reference/ig-user.md) | Business and Creator accounts. Returns `followers_count` and `follows_count`. None of its documented edges lists followers or following. | Counts only |
| [User Profile API](https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-instagram-login/messaging-api/user-profile.md) | Says whether one person follows the business, but only after that person has messaged it. | No |
| [Basic Display API](https://developers.facebook.com/docs/instagram-platform/changelog) | Deprecated 4 December 2024. All requests return an error. | No |
| [Export Your Information destinations](https://developers.facebook.com/documentation/data-portability/overview) | A user can send data to an approved third party. Its [documented data types](https://developers.facebook.com/documentation/data-portability/core-data-types) don't list followers. | Unconfirmed |
| Unofficial APIs, scrapers, and browser automation | Depend on undocumented endpoints, session cookies, or passwords. | Rejected |

## Open lead

Export Your Information also offers an "archive" type for Instagram data that has no standard type. We have not checked whether it includes follower lists. Even if it does, becoming a destination requires a hosted backend, DTI Trust Registry registration, a verified Meta business, OAuth, a privacy policy, and Meta review. That is a product decision, not a small integration.

## Not without explicit approval

Collecting passwords, session cookies, or tokens, and calling undocumented endpoints.
