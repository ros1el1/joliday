# Joliday

Mobile-first React travel planner. Use Node 22.12+ or Node 24 and run `npm ci`, `npm run dev`. Run `npm test` for the PGlite permissions test and `npm run build` to produce the static site in dist. Publish the contents of dist including .nojekyll to the root of gh-pages. Hash routes support refresh under /joliday/.

## Data modes

Without backend settings the site uses synthetic trips and browser localStorage. This is a single-device sandbox. Shared text and downloaded stories are snapshots. Browser storage is limited, particularly for photos. Avoid sensitive information.

For a connected build, apply schema.sql once to a fresh Supabase project, enable email magic links and configure the site URL and redirect allowlist for the final HTTPS Pages URL including invite query strings. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.local before building. Use only a public client key. Never publish a service key. Rebuild and redeploy. The account starts empty and does not import local trips. Open a link in another browser, confirm an RSVP and check for updates after ten seconds. Verify email delivery, redirects, storage limits and access controls with test accounts before using real data.

Trip members can see group entries including photos, notes and packing items. Budget is stored separately on the profile. The invite preview includes the organizer, dates and schedule titles and times. Updates use version checks and polling. Hosting, email and external services are not provisioned by this repository.

## Connect a new Supabase project

1. Create a project at https://supabase.com/dashboard/new. Keep the database password private.
2. In SQL Editor, create a query, paste the full contents of [schema.sql](schema.sql) and run once. The script creates a private schema and exposes one RPC to the public Data API. Keep the Data API enabled.
3. In Authentication → URL Configuration, use `https://ros1el1.github.io/joliday/` as the Site URL. Add that URL and `https://ros1el1.github.io/joliday/?join=**` to Redirect URLs.
4. Enable email sign-ins and new signups. In Authentication → Email Templates, include `<p>Your Joliday sign-in code is {{ .Token }}</p>` in the Magic Link and Confirm Signup templates. Keep the confirmation links. Codes allow installed apps to finish sign-in without switching browser contexts.
5. Configure custom SMTP before inviting outside users. Supabase's default email service restricts recipients to project team members.
6. From Connect, copy the project URL and publishable key into public/config.js as url and publishableKey. These are public browser settings. Rebuild and publish as above. Alternatively update config.js directly on gh-pages for the current build and mirror those settings in public/config.js on main before the next deployment.
7. Verify with two email addresses. Sign in, create a trip, invite a second account and check that the guest can add an activity in Collaborate mode and the organizer receives it. Then test revoked invites. Local demo data stays separate.

## Installation

Open Joliday in Safari on iOS and use Share → Add to Home Screen, or use the install command in Chrome or Edge. Installation help is also under You → Settings. The service worker caches static application files. Account data and live edits require a connection.
