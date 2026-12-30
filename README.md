# Instagram Follower Tracker

A privacy-first React + TypeScript starter app for comparing Instagram follower and following exports.

## Current scope

- Import Instagram follower and following JSON files.
- Compare accounts you follow against your followers.
- Show accounts you do not follow back and mutual followers.
- Import a second export to identify newly-followed and unfollowed accounts.
- Store up to 30 snapshots in browser local storage.
- Export the currently selected username list.

## Important limitations

This MVP does **not** connect to Instagram or use Meta's API. Meta's official Instagram APIs do not provide the complete follower/following relationship data needed for a personal-account unfollower tracker. The app intentionally does not collect Instagram passwords, cookies, or session tokens.

"Recently unfollowed" is inferred by comparing the latest imported follower snapshot with the previous one. It cannot identify people who unfollowed before the first snapshot was imported.

## Run locally

```bash
npm install
npm run dev
```

Open the local URL printed by Vite.

## Build

```bash
npm run build
```

## Instagram export

In Instagram, open **Accounts Center → Your information and permissions → Download your information**. Request the follower and following information in JSON format. Extract the downloaded ZIP and select the relevant follower and following `.json` files in the app.

The export's exact file layout can vary. If import fails, inspect the JSON structure and update `src/lib/instagramExport.ts`.

## Privacy

Imported data is stored in this browser's local storage. It is not sent to a server. Clearing this browser's site data removes the stored snapshots. This is a starter implementation, not a security-audited product.
