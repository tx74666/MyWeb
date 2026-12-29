# Random Realm

Violet Meteor Studio's public game portal. The English and Simplified Chinese pages share one static entry point under `public/random-realm/`. The site uses no account or server-side storage.

## Preview

Run `npx wrangler@4 dev --local` from the repository root. Open the local URL printed by Wrangler. Check the redirect from the root, navigation between Home, About and Community, language selection, film playback, five screenshots and the community links at desktop and mobile widths. Verify that Join Discord opens the server invite and that Randy’s Discord, YouTube and X links each open the individual profile. Check both Steam Playtest and Steam Discussions.

## Deployment

Cloudflare Workers Builds deploys the main branch. Only `public/` ships. Keep the Worker identifier in `wrangler.jsonc` synchronized with the connected service. When changing the host, update the share image in the homepage and the Console shortcut together.

## Media

The art and game footage belong to Random Realm. The 30-second preview combines the parkour and arena recordings. Use the public Steam page for access to the playtest.
