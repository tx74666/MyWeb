# Random Realm

Violet Meteor Studio's public game portal lives at https://randomrealm.pages.dev/. The English and Simplified Chinese pages share `public/index.html`. The site uses no account or server-side storage.

## Preview

The `#randy` section introduces the creator before the personal links. Check that the bio and heading switch languages together and that the three links stay visible on narrow screens.

Run `npx wrangler@4 pages dev public` from the repository root. Open the local URL printed by Wrangler. Check the homepage at `/`, navigation between Home, About, Journal and Community, language selection, film playback, five screenshots and the community links at desktop and mobile widths. Verify that Join Discord opens the server invite and that Randy’s Discord, YouTube and X links each open the individual profile. Check both Steam Playtest and Steam Discussions.

## Journal

The site ships an approved public v1 issue in `public/journal.json`. While the journal is visible, it checks the same public release as the lobby at most once a minute. The previous nine-entry release is skipped during the transition. A failed refresh keeps the last valid issue. Never copy editor state, drafts or credentials into `public/`.

Publish future issues through Codex Console → RandomRealm → Lobby journal. Updates combine news and logs for the last 30 UTC calendar days. A marked milestone moves to Legacy after that window. Articles stay in author order. The site displays plain text and uses the lobby’s bilingual markers.

Run `node --test tests/journal.test.mjs` with Node 24. At `#journal` check both tabs, page navigation, mobile Back, a language change halfway through a long article, and the saved edition with the remote feed blocked.

## Deployment

Publish the contents of `public/` to the production branch of the Cloudflare Pages Direct Upload project `randomrealm`. Put `index.html` at the archive root. A Git push alone does not publish Pages. Verify the homepage, charts, manifest and mobile icons at https://randomrealm.pages.dev/ after each release.

The separate Workers build keeps public routes and version previews disabled in `wrangler.jsonc`. Keep both flags disabled.

## Media

The art and game footage belong to Random Realm. The 30-second preview combines the parkour and arena recordings. Use the public Steam page for access to the playtest.
